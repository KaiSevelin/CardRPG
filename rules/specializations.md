# Specializations (Draft 0.3)

Every major node in the graph across the **four Ways**, drawn from the world document
([../worldinfo/Firma.md](../worldinfo/Firma.md)) wherever it has one. The names are mostly the
world's; the **axis** and **cost** columns are the [leveling.md](leveling.md) §5a template applied to
them, and the handful of nodes marked ✱ are additions the audit below argued for.

Two columns carry different weight:

- **Pays in** for a **Way of Mind** school is *written in the world already*. Those are not proposals.
- **Leans on** is mostly a proposal, and the places where it is forced are marked.

**Who these people are is content now.**  **[MOVED 2026-11-21]** Fifty paragraphs saying what an
Ironclad is for, what a Flagellant thinks is happening and why a Knight can afford to be one had
been written by hand into one copy of the players' handbook, and into the exact region the handbook
generator overwrites. They were the only description of any of these people in the whole book, they
were in no pack and on no page, and one `npm run handbook` would have taken all fifty. They are
`TITLE_BLURBS` in `module/content/title-blurbs.mjs`, checked in both directions the way the card
blurbs are: a title with no paragraph fails the suite and a paragraph for a title that no longer
exists fails it too.

Six of the Way of Faith titles share a paragraph rather than each having one, because the Five and
the three Books are introduced by the arrangement between them and not one god at a time. So an
entry names every title it covers and the suite holds the invariant that matters, which is that
every title is covered exactly once.

---

## The find: the world already priced magic

Every magic school in Firma states what learning a formula costs, and nearly every one of those costs
is a rule this game already has or has already parked:

| School | The world's price | The rule it already is |
|---|---|---|
| **Necromancy** | each formula learned means **forgetting something else** | **Taint** of the mind, bound (core-rules §8) |
| **Poison** | each preparation costs **Focus equal to the formula’s strength** | Spend it once per copy. Used slots clear on a long rest. |
| **Shadow** | a **Wild card** in your deck per cast, until you sleep | **Wild magic** (core-rules §6) |
| **Blood** | learning costs **damage equal to the strength**; 4–5 is permanent | Health, and **permanent injuries** ([ideas.md](archive/ideas.md)) |
| **Tattoo Magic** | each formula gives the GM a **secret** against you | **Secrets** (skill-rules §5) |
| **Asceticism** | you give up **body parts** | **permanent injuries** ([ideas.md](archive/ideas.md)) |
| **Elemental** | money and materials | downtime (skill-rules §6) |
| **Glamour** | the elves do not teach for free | an **obligation** ([leveling.md](leveling.md) §4) |
| **Spiritualism** | a **pact with a minor god** per formula | an **obligation** |
| **Household** | negotiating with elf-kin | an **obligation** |
| **Divination** *(new)* | a **prophecy** the GM holds, one per formula | a **text obligation** ([leveling.md](leveling.md) §4) |
| **Ward** *(new)* | you may only learn a ward against magic **already used on you** | a **text obligation**, and a campaign |
| ~~Priest~~ | **vows or a pilgrimage**, whatever the school | moved — it is a whole Way now, see below |

> **Formula strength is 1–5**, and that is the spell-slot cost. A strength-3 formula takes three of
> your slots. "Some spells cost more than one slot" was already written in the world; it just was not
> written in the rules.

Four of those costs are the same shape — something owed to whoever taught you — and they are now one
mechanic: an **obligation** is a feature the character **cannot remove**. The GM writes it and the GM
holds it, and no prune, rest or level takes it off the sheet. One answer serving four nodes.

### Forgetting is a Taint card, not a prune

The world's price for a necromantic formula is *forgetting something else*. Read literally that is a
**prune** — delete a card — and reading it literally was a mistake, for four reasons:

1. **A prune is a reward everywhere else** ([leveling.md](leveling.md) §4): it is the only way to
   drop a dead card. A cost that uses the same verb as a benefit asks the player to be hurt by the
   thing they have been taught to want. If the player chooses the card, they bin their worst one and
   the price is nearly nothing; if the GM chooses, it can delete the card the character is built on.
   There is no setting in between.
2. **Deletion is invisible.** A card that is gone is never drawn, never seen, never felt. The table
   notices a necromancer's price exactly once — on the level-up — and then forgets it, which is a
   strange fate for a mechanic about forgetting.
3. **It pushes the wrong axis.** The Necromancer leans on **Preparation**. A forced prune is a
   **Deck shape** effect, so the cost pulls against the identity instead of expressing it.
4. **It only goes one way.** Nothing in the rules returns a pruned card, so the price compounds with
   no ceiling and no exit.

**Taint of the mind does all of it better, and it is already written.** Dark magic is the named
source for skill-deck Taint (core-rules §8), it has a face in the icon set, and it has a threshold
with teeth at 3. It is **dilution instead of deletion**: nothing is lost, the deck you think with
simply fills up with holes, and you meet one every few draws for the rest of the character's life.
That is what forgetting feels like from the inside, and it is felt at the table rather than recorded
on a sheet.

> **A formula puts one bound Taint (mind) card in your skill deck.** Bound means a cure and
> Cleansing will not lift it — *except* by taking the formula with it. Surrender what you learned and
> the hole it left closes.

The exception is the whole design. The price is reversible at exactly the right cost, so a
necromancer is never trapped by an early choice, and the trade is stated in one sentence: **you may
have the knowledge or the clear head, not both.**

Two consequences worth seeing before this is built:

- **At the third formula a necromancer is Afflicted** — max Health −3, plus **The Grave Cold**:
  cold to the touch, no breath in the air, animals that will not come near and Aecht's priests
  who call you kin (core-rules §8, ruled 2026-12-13). That is a real mark and it
  arrives on schedule, which is what the node wants. It is also a quarter of a 12-Health character,
  so the affliction's own effect should be flavour and standing, **not** another number: the −3 is
  already the number.
- **The price is per formula *learned*, not per slot prepared.** So a necromancer's library stays
  short while other schools hoard a book and choose on the morning. Breadth is the thing this school
  cannot have, which is a sharper constraint than any penalty — and it is the Preparation axis read
  from the opposite end.

---

## Way of Mind — 13 schools, 4 crafts, 1 ritual

Direct magic is cast in combat. Ritual magic is not, and anyone literate can do it.

**Demonology and Engineer are built.**  **[BUILT 2026-11-20]** The world document leaned on both and
neither had a node. **Demonology** closes the Sides: Glamour is the Second, Spiritualism and
Necromancy are the Fourth, and the Third — the sacrifice-paid road to Sammel, Baal Fagor, the whole
founding war — had nothing. It takes **Control** rather than Preparation on purpose, because
Preparation plus *a pact* is Spiritualism, and the two would have collided on axis and currency at
once. The world also settles what it may not be: *"all summoning of demons and the like is done
through rituals"*, so the node spends a debt the ritual already incurred and summons nothing in a
fight. **Engineer** is the first of the four crafts to get a block, and it claims the one piece of
unowned machinery in the rules — **Corrode**, **Blunt** and repair ([core-rules.md](core-rules.md),
damaged gear) — which keeps it clear of Artillerist, Trapmaker and Musketeer. Its Tactic pays off at
the end of a fight rather than inside one, which is a deliberate exception to *"true on the turn you
are deciding where to go"*.
Its Signature **Shim and Wedge** is an action card rather than an item, because a Signature that
could be dropped, stolen or Corroded would be a different kind of object from every other one in
the book. It is the only Way of Mind card with a primary and a secondary, which is the point: the
craft casts nothing, so a reaction-only slate would have left it with a blank card.

**Tattoo Magic was already built, and the handbook was wrong about it.**  **[FIXED 2026-11-20]**
`module/content/way-mind.mjs` has carried the school's seven teachings since before this draft, all
of them `kind: "feature"` on the reasoning that *a thing usable without being equipped or prepared
is a feature* — and all eight pictures are drawn. Chapter 25 had named seven different formulas that
existed nowhere else, which would have orphaned the art and invented a second mechanism. The chapter
now lists what the content holds. This also answers the renewal question outright: a tattoo is never
cast, so nothing is consumed and nothing is renewed, and the price is a spell slot spent **for good**
plus a secret the GM writes down.

| Node | Leans on | Pays in |
|---|---|---|
| **Blood Magic** | Tempo | Health to learn, and blood to cast — often your own |
| **Necromancy** | Preparation | A bound **Taint (mind)** card per formula learned |
| **Elemental Magic** | Position | Money and materials (Air, Water, Earth, Fire, Ether) |
| **Poison** | Control | Skill cards set aside equal to the formula's strength |
| **Glamour** | Control | An elven debt, as an obligation |
| **Tattoo Magic** | Deck shape | A secret the GM holds against you, per formula |
| **Asceticism** | Deck shape | Parts of your body |
| **Shadow Magic** | Position | A **Wild card per spell cast**, until you sleep (core-rules §6) |
| **Spiritualism** | Preparation | A pact with a minor god, per formula, as an obligation |
| **Household Magic** | *(out of combat)* | Negotiation with elf-kin, as an obligation |
| **Ward Magic** ✱ | **Reactions** | Spent — a ward held in reserve is a card gone for the fight |
| **Divination** ✱ | **Support** | Someone else's turn — and a prophecy the GM holds over you |
| **Ritual Magic** ✦ | *(out of combat)* | Time, and a recipe that can go wrong |
| **Demonology** ✱ | **Control** | A **compounding debt** to something on the Third Side, per formula, as an obligation |
| **Engineer** ✱ | **Support** | Weight — the shop travels with you |
| **Brewer** | *(craft)* | — |
| **Smith** | *(craft)* | Materials, half the item's value — *The Forge* and *Proofing*, off the Guild Floor |
| **Jeweller** | *(craft)* | Materials, half the item's value — *The Setting* and *A Steady Hand*, off the Guild Floor |
| **Orator** | *(social)* | — |

✦ **Ritual Magic has content now, and this row is why it is the right shape.**  **[BUILT 2026-11-08]**
Four rituals, one per category of permanent injury &mdash; **Regrowth**, **Quieting**,
**Unbinding** and **Cleansing** ([core-rules.md](core-rules.md) §8). The node had been listed
since this Way was written and had never held a single formula, and both halves of what it needed
were already in the two words of its price: *time* is a **Progress** track and *a recipe that can
go wrong* is a **Pressure** track, so a ritual is a downtime challenge (skill-rules.md §6) rather
than a cast. And *"anyone literate can do it"* settles the gate: the scarce thing is the **recipe**,
not the caster, so no party is ever locked out of mending a character by how somebody levelled.

✱ **Divination and Ward Magic are not in the world document.** Divination was added for the Support
axis; Ward Magic replaces **Priest Magic**, which has become a Way of its own. Priest magic was one
node in Mind carrying an entire religion chapter, and both halves were the worse for it.

**Spiritualism stays in Mind**, and the world says why in one line: the minor gods *"grant no
miracles, but they are the basis of the Spiritualism school."* Faith is granted by gods who give
miracles; Spiritualism **bargains** with the gods who cannot. That is a clean seam, and the world drew
it rather than us.

### Ward Magic: the axis Mind did not have  **[PROPOSED]**

Removing Priest Magic left eleven schools and a hole. The histogram says which hole: **Way of Mind had
no Reactions node at all** — eleven schools and not one of them did anything on another creature's
turn. That is the same gap, found the same way, as the Support gap that produced the Divinator and the
Scout.

A mage who acts on someone else's turn is answering something, so:

| Part | |
|---|---|
| **Title** | **Warder** |
| **Stance** | You do not cast the first spell in a fight. You cast the last one. |
| **Leans on** | **Reactions** |
| **Pays in** | **Spent.** A ward is held in reserve and burns a card for the fight whether or not anything comes. |
| **Signature** | A card playable on another creature's turn that stops a ✦ Cast before it resolves. |
| **Gives up** | **Everything that is not magic.** Your wards answer spells and nothing else — against a warband with no caster you have paid for an empty hand. |
| **Pays to learn** | **You may only learn a ward against magic that has already been used on you.** Every formula in a warder's book is a scar. |

The learning price is the part worth keeping. It costs the rules nothing, it cannot be shortcut with
money, and it turns the school into a campaign: a warder's book is a record of what the party has
survived, and the GM fills it by using magic on them. It is also the sharpest *gives up* on the list
after the Divinator's — a build that is **useless in some fights** is a real risk, and it is flagged
as one: if Firma's encounters turn out to be mostly caster-free, this node needs widening to *any
incoming effect that draws fate*, which makes it a second Guardian and much duller.



**[RULED 2026-12-13]** The crafts and the two out-of-combat schools do not fit the six-axis template,
because the axes are all about a fight, and the answer is **a different kind of node** rather than a
second template. Ritual magic is three ordinary nodes off Letters; *Smith* and *Jeweller* are two
short branches off the Guild Floor (*The Forge* and *Proofing*, *The Setting* and *A Steady Hand*),
each handing over the training to make that group's items yourself ([equipment.md](equipment.md)
§10.6). The two that *are* titles have a fight to be in and got cells: Household Magic is Support /
a place you know, and the Engineer is Support / weight. Brewer lives in Poison and Orator in the Bard.

### The shape of Way of Mind  **[BUILT 2026-11-01]**

Twelve schools, and the grouping is **way-cards §3.4's own principle read one level up**: *what
makes a formula belong to its school is not what it does, it is what it costs.* Group the twelve by
the kind of creditor their price names and three trunk schools fall out, each with three behind it:

| Trunk school | The price takes | Behind it |
|---|---|---|
| **Blood Magic** | **your own substance** — Health, every cast | Necromancy (a bound Taint), Asceticism (parts of your body), Poison (your competence outside the fight) |
| **Elemental Magic** | **the table** — coin and materials | Shadow Magic (a Wild in your own luck), Ward Magic (a card gone for the fight), Household Magic (a negotiation) |
| **Spiritualism** | **a person, who remembers** — a pact | Glamour (an elven debt), Tattoo Magic (a secret), Divination (a prophecy) |

The two schools that are **not in the world document** — Ward Magic and Divination — sit at the
leaves, which is where a thing added to fill an axis belongs: nothing hangs off them, so if either
turns out to be wrong it can be cut without reshaping a branch.

```
  MIND                  (Preparation / spell slots)
  ├─ BLOOD MAGIC        (Tempo       / your own Health)
  │  ├─ NECROMANCY      (Preparation / a bound Taint)
  │  ├─ ASCETICISM      (Deck shape  / an empty hand)
  │  └─ POISON          (Control     / Focus)
  ├─ ELEMENTAL MAGIC    (Position    / reagents)
  │  ├─ SHADOW MAGIC    (Position    / a Wild until you sleep)
  │  ├─ WARD MAGIC      (Reactions   / Spent)
  │  └─ HOUSEHOLD MAGIC (Support     / a place you know)
  ├─ SPIRITUALISM       (Preparation / a pact)
  │  ├─ GLAMOUR         (Control     / an elven debt)
  │  ├─ TATTOO MAGIC    (Deck shape  / a secret)
  │  └─ DIVINATION      (Support     / someone else's turn)
  ├─ DEMONOLOGY         (Control     / a compounding debt)
  └─ ENGINEER           (Support     / weight)
```

**Household Magic's cell closes an [OPEN] above** rather than leaving it open. The out-of-combat
schools do not fit a template built for a fight — but a node with **no** cell cannot be checked
against its siblings at all, and an unchecked node is how two schools come to charge the same price
without anyone noticing. **Support / a place you know** is the honest reading: a household mage
supports a party *between* fights, which is the same axis the Tactician and the Divinator sit on for
entirely different reasons.

#### Way of Mind has no cross edges, and that is the design

[leveling.md](leveling.md) §1 says why in one line, and building the Way confirmed it: *the only
cross edges worth wanting in Mind would arrive at a school's deeper nodes — formulas without the
school's cost, the forbidden kind.* Shade and Strength cross because their content is **cards**, and
a card is a card whoever holds it. **Mind's content is its price.** A cutpurse who learns a gambler's
trick has learned a trick; a necromancer's formula learned without the Taint is not the same formula.

So the validator checks the absence: **every node in this Way has exactly one predecessor, and that
predecessor is in this Way.** The two Ways that cross are checked for crossing correctly; this one is
checked for not crossing at all.

#### The three crossings the test permits, and why Mind declines all three

The cell test does not care which Way it is run on, so it finds three legal pairs here — and this is
the first time the answer to *all* of them is no:

| Permitted pair | On | Declined because |
|---|---|---|
| **Asceticism ↔ Tattoo Magic** | *Deck shape* | Both spend capacity for good, which is why the test likes them. One pays in **fingers** and the other in **secrets**, and an edge would let a tattoo mage reach the empty-hand rules without giving up a hand. |
| **Glamour ↔ Poison** | *Control* | An elven debt and a set-aside skill deck are both control bought with something, and they are not the same something. Nothing an elf is owed teaches a dose. |
| **Divination ↔ Household Magic** | *Support* | A prophecy the GM holds and a negotiation with elf-kin. The only thing they share is that somebody else is owed, which is true of half this Way. |

**One reason covers all three, and it is the Way's rule rather than three separate judgements:** the
cell test asks whether two nodes are *adjacent in design space*, and in Mind that is never enough,
because **a formula without its school's price is not that formula.** The test is a floor, not a
mandate — and this is the Way where the floor and the ceiling are the same height.

#### What the minor nodes hand over

**A minor node grants its trunk school's formula, never the destination's.** A node on the run from
Blood Magic to Necromancy is still a Blood node, so it hands out Blood's list — which is the same
rule as the cross-edge one, applied inside a branch where it is much easier to break by accident.

Elemental Magic's four runs needed **no new content at all**: *Rain*, *Lightning*, *Frost* and
*Scorch* have been written since the combo clause was ([way-cards.md](way-cards.md) §1.4), and
nothing in the game ever handed one over — they were on the starter actor because the setup routine
put them there. The **Rain-plus-Lightning pair the `when` clause exists to demonstrate** is now two
nodes on one branch, six slots between them, reachable by levelling.

---

### Divination: the one deck nobody may touch  **[PROPOSED]**

A diviner peeks — but at *what*? Three of the four obvious answers are already spoken for:

| Peek at | Why not |
|---|---|
| **An enemy's intent card** | That is **Foresee**, and core-rules §3 is explicit: *a caster who can Foresee every round shouldn't exist.* Divination is already listed there as one of the things that may reveal an intent, so a whole school cannot be built on it. |
| **Your own action deck or hand** | That is **Deck shape**, and Tattoo Magic and Asceticism already hold it. |
| **Another player's hand** | Hands are private by design ([../foundry/hud-spec.md](../foundry/hud-spec.md)), and this is a table problem, not a mechanic. |
| **A fate deck** | ← unclaimed, and it is the only hidden randomiser in the game |

**The fate deck is the right target, and the rules have already built the fence around it.** The
mechanism is now a keyword in core-rules §6 — **Read N**, *look at the top N cards of one fate deck
and put them back in any order* — so cards and features reference it the way they reference *Foresee*,
and *Read 1* covers plain looking without a second keyword. Three things written for other reasons
make it work:

1. **Every character has their own 20-card fate deck**, and so does every NPC *type* (core-rules §6).
   So a fate deck is a thing that belongs to somebody, and reading somebody else's is a service.
2. **A Miss or a Critical reshuffles the deck.** This is the whole balance of the mechanic, for free:
   you can aim **one** good draw and never bank two, because the moment the good one is used the
   order you arranged is gone.
3. **The composition is known** — 1 Miss, 1 −2, 4 −1, 8 ±0, 4 +1, 1 +2, 1 Critical — so looking at
   three cards finds one of the three swing cards **about 40% of the time**. The other 60% is worth
   roughly +1 to somebody. Real, but not a guarantee.

#### The node

| Part | |
|---|---|
| **Title** | **Divinator** |
| **Stance** | You do not win the fight. You decide who does, and when. |
| **Leans on** | **Support** — the only axis Way of Mind had no node on, and the honest one: foresight nobody acts on is a feeling, not an effect. |
| **Pays in** | **Someone else's turn.** Everything you set up is cashed by another character, and only if they act before the deck reshuffles. |
| **Signature** | **The Reading** — ✦ Cast, a primary half: **Read 3** (core-rules §6) on any one fate deck — a companion's, or an enemy type's. |
| **Gives up** | **Your own fate.** No divination of yours may look at or reorder **your own** fate deck, ever. The seer is blind to themselves. |
| **Not** | not an intent-reader (that is Foresee), not a deck-shaper, not a damage school |
| **Pays to learn** | **A prophecy**, one per formula: the GM writes down one true thing about your future and keeps it. You may not act to prevent it. |

#### Why it holds up

**It passes the swap test** ([leveling.md](leveling.md) §5a.2) harder than anything else on the list.
Offer *The Reading* to a Blood mage, an Elementalist, a Shadow mage or a Necromancer and every one of
them turns it down, because the one deck it may never touch is their own. A card that cannot help the
caster is useless to eleven of the twelve schools and definitive for the twelfth.

**The subtraction is the identity**, which is what §5a.3 asks for. *Blind to themselves* is one clause,
needs no bookkeeping, is enforceable by eye, and is the oldest thing in the mythology of seers. It
also does the balancing: a diviner who could stack their own deck would be a damage school with a
tell, and the ban is what forces the node onto Support instead.

**The price is the mirror of Tattoo Magic.** Tattoo Magic gives the GM a **secret about your past**
(skill-rules §5); Divination gives them a **prophecy about your future** and forbids you to dodge it. Same
shape, opposite direction, and it stays on §4's loosest rung — a sentence the table enforces, with
nothing to run.

**Its best turn is the enemy's deck.** Fate decks are per NPC *type*, so putting the Miss on top of
the goblin deck fails the next goblin to swing, whichever goblin that is. Core-rules §6 already notes
that precision scales with importance for Blessed and Cursed; divination reads the same scale from
the other end — worth most against a warband, exact against a boss.

#### Three mechanisms considered and not taken

| | Why not the Signature |
|---|---|
| **Read the top card** (look, don't touch) | Information with no commitment is advice. It also slows the table to a crawl, because everyone asks the diviner before acting. Fine as a cheap secondary half; too thin to name a school after. |
| **Avert** (top card of a fate deck to the bottom) | Strong and clean, but it is one denial with no texture, and it is nearly Cursed in reverse. **Better as a deeper node** in the branch. |
| **Hold a draw** (draw a fate card now, face down; the next character to draw fate uses yours) | Genuinely good, and very divination — you took a piece of fate out and spent it later. But it is a token on the table and a rules edge around who-draws-when. **Better as a deeper node**, where it reads as the school's mastery. |

All three are fate-deck shapes, so the branch has somewhere to go: *read* at the trunk, *order* at the
title, *avert* and *hold* beyond it.

> **[MEASURED 2026-12-13] In band, and its best turn is a companion's deck, not the enemy's.**
> Prepared by a caster with a wand, against five fights
> ([../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md) §6):
>
> - **On the enemy's deck it is worth about nothing**, −0.5 to +0.5. Three cards reordered only
>   delay the bad ones unless a Miss sits among them, and the bolt it replaces is worth more.
> - **On a companion's deck it is +1 to +6**, the same as the strength 2s that deal damage
>   (*Blood Price* +1 to +4, *The Borrowed Hand* 0 to +6). The simulation has no companion, so this
>   lets the hero's own deck stand in for one who fights like them: best card on top, Miss last.
>
> That is the node's own claim, *Support*, and it holds. The paragraph above about failing the next
> goblin is true and small: a warband's Miss is one card in twenty, and Read 3 finds it rarely.

## Way of Shade — restructured  **[PROPOSED]**

Firma's Shade chapter is twelve headings with nothing under them, so this is the cheapest of the
three Ways to change — and it needed it most. Three problems, in order of size:

**Three of the twelve do not fight.** Spy, Fence and Politician do nothing in a combat, and a major
node is a fighting identity. Shade therefore had **nine** fighting nodes against Strength's twelve
and Mind's twelve: the symmetry was on paper only. All three come back below as minor-node clusters,
which is what [leveling.md](leveling.md) §4 wants the nodes between titles to be.

**Two of the twelve are weapons.** Archer is a bow and Pistolier is a gun — the same error the
Strength list made eight times. One *ranged* node per Way is a playstyle; two is a weapon list. And
Pistolier's price, everything staked on one shot, **is Assassin's price**, which is why Pistolier kept
colliding with its neighbours in both Ways. It is absorbed.

**Bard had no price at all.** The Pays in column was blank — the tell for a node nobody has decided
anything about yet.

| Node | Leans on | Pays in | Follows |
|---|---|---|---|
| **Thief** | Control | A free hand and a light weapon | Shade |
| **Scout** ✱ | **Support** | **Being alone** — ahead of the party, where nobody can reach you | Shade |
| **Duellist** | Reactions | **A hand** — no shield, ever | Shade |
| **Assassin** | Tempo | **Spent** — the opening is a card gone for the whole fight | Thief |
| **Cutpurse** ✱ | Position | **A slot kept free** — what you lift has to go somewhere, so a hand or a belt stays empty for it | Thief |
| **Burglar** ✱ | Preparation | **Weight** — the kit, the rope, the bar, the lantern | Thief |
| **Archer** | Position | **Range** — hands full, and ruined by anything adjacent | Scout |
| **Trapmaker** | Preparation | **A turn spent early**, on a guess about where the fight happens | Scout |
| **Acrobat** | Position | **Weight** — carries nothing heavy | Duellist |
| **Bard** | Reactions | **Someone else's turn** — your cards fire on theirs, never on yours | Duellist |
| **Gambler** ✱ | Deck shape | **The fate deck** — a Miss *and* a Critical of your own, permanently | Duellist |
| **Half-mage** | Preparation | **Spell slots** — few, and neither one thing nor the other | Duellist |

✱ **Scout, Cutpurse, Burglar and Gambler are not in the world document.** The first three are in
[leveling.md](leveling.md) §1's sketch of this very Way, which turned out to be right before the list
was; Gambler is new, and the Dream Guild is where it comes from.

### The shape

Twelve nodes is also the first **tree** written for any Way, because the audit's main lesson was that
uniqueness is a sibling property and a flat list cannot be checked at all:

```
  SHADE            (Position    / halves)
  ├─ THIEF         (Control     / a slot kept free)
  │  ├─ ASSASSIN   (Tempo       / Spent)
  │  ├─ CUTPURSE   (Position    / a slot kept free)
  │  └─ BURGLAR    (Preparation / weight)
  ├─ SCOUT         (Support     / being alone)
  │  ├─ ARCHER     (Position    / range)
  │  └─ TRAPMAKER  (Preparation / a turn spent early)
  └─ DUELLIST      (Reactions   / halves)
     ├─ ACROBAT    (Position    / weight)
     ├─ BARD       (Reactions   / someone else's turn)
     ├─ GAMBLER    (Deck shape  / the Fate deck)
     └─ HALF-MAGE  (Preparation / spell slots)
```

**Every sibling set differs on both coordinates**, not merely on the cell, so this Way satisfies the
original strict form of the writing rule and not only the relaxed one:

| Siblings | Axes | Resources |
|---|---|---|
| Thief, Scout, Duellist | Control, Support, Reactions | a slot, being alone, halves |
| Assassin, Cutpurse, Burglar | Tempo, Position, Preparation | Spent, a slot kept free, weight |
| Archer, Trapmaker | Position, Preparation | range, a turn spent early |
| Acrobat, Bard, Gambler, Half-mage | Position, Reactions, Deck shape, Preparation | weight, someone else's turn, the Fate deck, spell slots |

Two repeats are left in, deliberately, and both are instructive:

- **Duellist follows Shade on the same resource**, halves, and **Bard follows Duellist on the same
  axis**, Reactions. Neither is a fault: the cell rule governs *siblings*, and a child free to
  deepen its parent is what a branch is **for**. Bard is the Duellist's reactions pointed at somebody
  else.
- **Cutpurse follows Thief on the same resource**, a slot kept free **[RULED 2026-12-27]**. It
  paid in deck size while *Up the Sleeve* took a card into your deck; it takes an item now, and the
  price is the room to put it in. Weight was the first answer and Burglar, its sibling, already
  pays in weight, so it is the parent's price deepened instead — the same move as Duellist's.
- **Acrobat and Burglar both pay in weight**, in opposite directions — one carries nothing, one
  carries a kit. They sit in different branches and read as a contrast rather than a collision.

### Cross edges: three, all sideways  **[PROPOSED]**

[leveling.md](leveling.md) §1 allows an edge between branches when it arrives at a **title** and
matches the source on **exactly one** half of the cell. Shade's second tier has three such pairs
worth having:

| Edge | Matches on | Reads as |
|---|---|---|
| **Cutpurse → Acrobat** | axis, *Position* | both work a crowd at arm's length — one through its pockets, one through its gaps |
| **Burglar → Trapmaker** | axis, *Preparation* | the kit put down in advance instead of carried in |
| **Burglar → Acrobat** | resource, *weight* | the same cost paid in the opposite direction — the contrast noted above, made into a route |

All three join nodes at the **same tier**, so none of them shortens a path. They widen it, which is
what a cross edge is for.

The test permits four more — Burglar ↔ Half-mage and Trapmaker ↔ Half-mage on *Preparation*,
Archer ↔ Acrobat and Cutpurse ↔ Archer on *Position* — and all four are declined. Spell slots are not a thing a kit or a
trapline teaches, and the last two are sound but surplus: **three cross edges in a twelve-node Way is
already a lattice**, and a fourth starts turning the tree into a mesh. **The test is a floor, not a
mandate.**

**Assassin has no cross edge, and the test produced that rather than a decision about Assassin:**
nothing else in the Way leans on Tempo and nothing else pays in Spent, so the deepest commitment in
Way of Shade stays reachable only through Thief. The Way's own cells name the node you cannot stumble
into.

> **What the Dream Guild is for.** A lattice needs a reason or it is a convenience, and the guild is
> already the Way's creditor (below). A Cutpurse learns the Acrobat's trick because the same
> organisation teaches both and keeps the books on both.
>
> **[RULED 2026-12-27] The Cutpurse leans on Position, and its crossing goes to Acrobat.** It leaned
> on Deck shape and crossed to Gambler while *Up the Sleeve* took a card into your deck. It takes an
> item now, and *Light Fingers* fires on where you end your turn, so the axis followed the card.

### The find: Way of Shade owes nobody

Every single Way of Mind school states a price to a *person* — an elven debt, a pact with a minor
god, vows, a secret the GM keeps. **Not one Shade node owes anything to anyone.** Their prices are
all mechanical, which makes the whole Way feel self-taught, and it leaves the obligation machinery
([leveling.md](leveling.md) §4) serving five Mind nodes and nothing else.

The world already has the creditor. The **Dream Guild** is *a criminal organisation with branches in
every district* ([../worldinfo/Firma.md](../worldinfo/Firma.md)), it moves dreamwort out of Marke,
it is said to hold a treaty with the Horde, and Highfall pays it in troops and slaves. Nobody learns
to pick a lock in that city without somebody knowing.

> **Proposed:** the Thief trunk carries a **Dream Guild obligation**, and it binds in text — §4's
> loosest rung. *They get a cut. They will ask for a favour, and the favour will be inconvenient.*

That one obligation gives the GM a standing hook into any Shade character, gives Fence and Cutpurse
something to be about, and costs the rules nothing to run.

### Spy, Fence and Politician

Demoted, not deleted — as clusters of **minor** nodes along the branches they belong to, carrying
skill cards, training and know-how:

| | Sits on the way to | Gives |
|---|---|---|
| **Spy** | Scout | know-how in courts and crowded cities; training in disguise; the Wits cards a watcher needs |
| **Fence** | Cutpurse | know-how in valuing and moving stolen goods; the contact who buys |
| **Politician** | Bard | know-how in a council chamber; the Presence cards for a room that has already decided |

This is the answer finding 5 wanted and it solves the other half of the problem: a trunk that was
three levels of filler waiting for a title now has three recognisable professions sitting on it.

### What changed

| | |
|---|---|
| **Added** | Scout (Support — Shade had none), Cutpurse, Burglar, Gambler |
| **Absorbed** | Pistolier → Assassin |
| **Demoted** | Spy, Fence, Politician → minor-node clusters |
| **Priced** | Bard, which had no Pays in; Duellist's *one enemy at a time* made concrete as a secondary spent naming them |
| **Unchanged** | Thief, Assassin, Trapmaker, Archer, Acrobat, Half-mage |

> **[DONE 2026-12-13]** The world document's Shade and Strength chapters now list the built titles
> (twelve each), with the weapon types written as trainings, and Spy, Fence, Politician and
> Pistolier placed under the titles that absorbed them.

## Way of Faith — 12 gods  **[PROPOSED]**

A fourth Way. Firma's **Religion** chapter is longer than any of its specialization chapters: six
bodies of worship, sixteen named gods, tenets, saints, holy books, orders of knights, secret police
and assassin sects. All of that was reaching the rules through **one node** called Priest Magic. It is
a Way.

### The gods, and what their miracles are

The world states a **Miracles** line for every god that grants any, and the first draft of this Way
read those as pointers into Way of Mind's schools — Valtor *is* Tattoo Magic, Sessyfyn *is* Elemental
Water, and so on. **That was too tight.** Now that priests have a Way of their own, each god's
miracles are **its own specialization**, written for that god. The world's Miracles line says what the
god's magic is *like*; it is a lineage note, not an equals sign.

| God | Religion | Miracles are like | Of the kind |
|---|---|---|---|
| **The Eternal God** | Church of the Eternal God | Ascetic | denial, endurance, the clean body |
| **The Eternal Spirit** | Church of the Eternal Spirit | Air | breath, distance, the unseen |
| **Sessyfyn** | The Five | Water | the sea, weather, wisdom to the edge of madness |
| **Valtor** | The Five | Strength | fury, the drum, the body made a weapon |
| **Fagar** | The Five | Glamour | masks, seeming, the trick that works once |
| **Vulpet** | The Five | Necromancy | the dead, the outcast, the land beneath |
| **Brendan** | The Five | Earth | growth out of barren ground, slow and certain |
| **The Grey** | The Grey | Shadow | the unseen approach, the silent kill |
| **The Purple** | The Grey | Poison | the dose, the brew, the slow failure |
| **The Yellow** | The Grey | Glamour | the lie, the rumour, the false face |
| **Vax** | Vax of the Amber District | Strength | war, plainly — the club, the shield, the line |
| **The First** | The First of Echterhof | Ether | blood, the long night, what does not die |

Two things this unlocks, both of them the point of the change:

- **Fagar and The Yellow may both be "Glamour" without colliding.** One is a trickster who deceived
  his own parents once and fathered gods by it; the other is a sect with a *book* of misinformation
  techniques and a network of rumour-spreaders. They share a flavour and nothing else, and under the
  old mapping only one of them could exist.
- **Valtor and Vax may both be "Strength".** One is the berserker's god of fury and drums; the other
  is war as an institution, in the Amber District, with a spiked club. Again: same word, different
  god, different list.

**The old selection rule — one god per miracle — is retired.** It bought a tidy table and paid for it
by letting an arbitrary constraint pick the roster. The better reasons are the ones the roster now
follows: **The Grey is complete** at Grey, Purple and Yellow, matching its three holy books and three
sects, and **Vax is the cleric-fighter**, which the Way had no room for before. What was given up is
Parfebe's Blood and The Fire's Fire; both remain Way of Mind schools, and an add-on can promote either
god later by declaring its religion.

The cost of the loosening is honest and worth saying: **twelve gods now need twelve short miracle
lists** rather than twelve filters on existing schools. The world sizes that for us — priest magic is
*"a shorter list than a mage's"* — so a god grants a handful of miracles, not a school.

### Twelve gods, twelve prices

Way of Faith is the inverse of Way of Shade. Shade is **narrow and deep** — three titles off the trunk
and nine behind them. Faith is **wide**: twelve doors at the top, because in this Way *the choice is
the content*, and it is the only Way where the first step closes the others for good.

> **[BUILT 2026-11-02] It was wide and shallow, and now it is wide and deep.** The sentence above
> used to end *wide and shallow*, and the shallowness was never argued for &mdash; it fell out of
> spending the whole title budget on breadth. Measured against the other three Ways it meant a
> priest reached level 5 and had nothing left in their own Way to walk toward, where every other Way
> puts nine or ten titles at tier 2.
>
> **The depth is four holy orders** ([way-cards.md](way-cards.md) §2.4), and the world had already
> written them: this chapter's own opening says Firma's Religion chapter holds *orders of knights,
> secret police and assassin sects*, and none of it was reaching the rules. The order is the tier and
> the religion only names it, so four titles serve twelve gods &mdash; the Black Circle and God's
> Spirit are one order under two churches, and an Inquisitor of Vax is as real as an Inquisitor of
> the Eternal God.
>
> **It costs the twelve-doors claim nothing.** A god is still exclusive, still for good, still the
> content; the orders sit behind the gods rather than beside them, so the first step closes just as
> many doors as it ever did.

That breaks the strict writing rule, and it has to. **Twelve siblings cannot lean on seven axes
without repeating**; the pigeonhole principle says so before anyone writes a word. So Faith is
distinguished the other way round:

> **The gods do not differ in what they push. They differ in what they take.**
> Twelve gods, twelve different resources, so all twelve cells are distinct by the resource alone.

| God | Religion | Leans on | Pays in |
|---|---|---|---|
| **The Eternal God** | Eternal God | Control | **Deck size** — obedience: your action deck holds no more than 12 cards, and each new action card replaces one |
| **The Eternal Spirit** | Eternal Spirit | Reactions | **Weight** — the spirit drifts through all the air, and carries nothing that anchors it |
| **Sessyfyn** | The Five | Support | **The fate deck** — the sea is not fair: a Miss *and* a Critical, permanently |
| **Valtor** | The Five | Tempo | **Burn** — his strength comes out of your hand, every time you ask |
| **Fagar** | The Five | Control | **Spent** — a trick works once |
| **Vulpet** | The Five | Preparation | **An ally** — she was driven out by everyone; nobody will stand beside you either |
| **Brendan** | The Five | Support | **A turn spent early** — beauty out of barren ground, and nothing he gives arrives quickly |
| **The Grey** | The Grey | Reactions | **Range** — close enough to touch, which is where the knife is |
| **The Purple** | The Grey | Control | **Taint** — you are the first to taste it |
| **The Yellow** | The Grey | Preparation | **Halves** — a lie is planted before anyone arrives, and kept up with a secondary every round |
| **Vax** | Vax | Position | **Health** — war is paid in blood and he counts yours first |
| **The First** | The First | Deck shape | **Spell slots** — the thinnest miracle and the dearest: few slots, and a deck narrow enough to hold them |

All seven axes are covered, no cell repeats anywhere in the four Ways, and two resources — *a slot
kept free* and *someone else's turn* — are deliberately left for the nodes **behind** each god.

**Control went from thin to the busiest axis.** It had 3 nodes across three Ways and now has 6, half
of them here, which answers the question the audit left open about whether Control was narrow or just
unexamined. It was unexamined: obedience, trickery and poison are all *doing something to someone
else's choices*, and a religion chapter is full of that.

### What the Way costs, as a Way

Every god grants its miracles on the same terms, and the world already wrote them: *vows or a
pilgrimage, whatever the school.* So **every node in Way of Faith carries an obligation** on top of
its own price — which is why *an obligation* is not listed as any single god's resource. It is the
entrance fee.

That is the real difference between this Way and Way of Mind, and it is worth stating plainly:

| | **Way of Mind** | **Way of Faith** |
|---|---|---|
| Who owns the magic | you do | the god does |
| When you pay | **once**, when you learn the formula | **continuously**, in how you behave |
| Paid in | your own substance — Health, Taint, secrets, body parts, money | obedience, and whatever the god's order asks this month |
| Who holds the price | the rules | the **GM** |
| If you stop paying | nothing; it is already spent | the miracles stop |

A mage who runs out of money studies less. A priest who breaks their vows has nothing.

### Exclusivity: the religion is the group

**The rule:** taking a god closes **every god of every other religion**, permanently. Gods of your
*own* religion stay open, so a pantheon's worshipper may come back for its other gods later.

> I am reading *"change between polytheistic religions are ok"* as movement **within** a polytheistic
> religion — a devotee of The Five may add Valtor and later Sessyfyn. Say the word if you meant that
> The Five and The Grey should also be open to each other.

Nothing new is needed for this and the earlier *jealous / tolerant* flag is withdrawn: **the religion
is simply the exclusive group**, nested inside the `faith` family. The behaviour a god gets falls out
of **how many gods its religion has** — which is content, not a rule.

| Religion | Gods | Taking one closes |
|---|---|---|
| **Church of the Eternal God** | 1 | every other god |
| **Church of the Eternal Spirit** | 1 | every other god, the Eternal God included |
| **The Five** | 5 | every god outside The Five |
| **The Grey** | 3 | every god outside The Grey |
| **Vax, of the Amber District** | 1 | every other god |
| **The First, of Echterhof** | 1 | every other god |

The world supports it closely. The Church of the Eternal God's first tenet is *"All other gods are
impure"*; the Church of the Eternal Spirit holds the same tenets, so the sister churches exclude each
other — they *"accept one another tolerably"*, which is not the same as letting you be both, and that
is what a schism is. The local gods are *"a myriad of small religions"*, **plural**: each is its own
religion with one god in it, which is why swearing to Vax ends the question as finally as swearing to
the emperor's god does.

### A religion of one must be worth it

Four of the twelve gods — the Eternal God, the Eternal Spirit, Vax and The First — are alone in their
religion. Choosing one of them is the most restrictive choice in the game: **one door, and no second
god, ever.** So:

> **A religion's size is its price.** Serve a pantheon and you may add its other gods later, a level
> each, going **wider**. Serve a lone god and you never will — so a lone god's branch runs **deeper**,
> and its gift is one no pantheon god gets.

That is a rule rather than four exceptions, and it sets the content constraint: a lone god's branch
should run about as many nodes deeper as its rivals' pantheons have spare doors, or
[leveling.md](leveling.md) §7's depth-consistency goes out of true.

Each lone god's gift bends a rule the others obey:

| God | The gift | What it bends |
|---|---|---|
| **Vax** | **His miracles need no free hand.** The spiked club is the holy symbol. | core-rules §4's free-hand rule — the single thing standing between a caster and a shield. This is what makes the **cleric-fighter** possible. **[2026-11-16]** It was the only thing in the game that bent that rule until the Half-mage's and Tattoo Magic's Tactics were built; bending it for a **priest** is still Vax's alone, and a priest is the one caster who was also going to want the shield. |
| **The First** | **His miracles return what they take.** Health drained from a living target comes back to you. | the Health economy — the only renewable pool in the game, and the price of it is written on the node: a narrow deck and few slots |
| **The Eternal God** | **Solidarity.** His miracles cast on a brother or sister in faith, another who holds Solidarity, keep their preparation: the miracle is not spent. | the cost rules, straight out of the third tenet: *"Help your brothers and sisters, and ask no coin."* |
| **The Eternal Spirit** | **The spirit drifts through all the air.** His miracles ignore range and cover. | the Position rules — the one caster for whom distance is not a question |

Each is a **cost waiver** or a **rule exception**, shapes 4 and 10 of §5a.4 — the two that carry the
most identity for the least arithmetic. And each is worth a closed door, which is the test.

> **[RULED 2026-12-13] A pantheon's second god costs a full level**, and it is not an entrance fee.
> Each god's node is a whole title: its Signature miracle, a Tactic, a slot, a branch behind it, and
> its own Obedience, which binds beside the first god's. Stacking vows is the price of going wide,
> and the lone gods' four extra nodes of depth are the other side of the trade. Weighed and declined:
> a cheaper second god, and letting only the first Obedience bind.

> **[BUILT 2026-11-01]** Each god's **Signature** and the nodes behind it. Twelve Signature
> miracles, sixteen more on the minor nodes, and the shape the Way argued for holds: a pantheon god
> has **two** nodes behind it and a lone god **six**, the difference being The Five's four spare
> doors. The validator computes both and subtracts them, so *a religion's size is its price* is
> arithmetic rather than an intention.
>
> **[SUPERSEDED 2026-12-31: every title is held, and every title's Tactic with it.]**
> **One thing the fourth Way broke that the first three never could.** *You only ever have your
> deepest title's Tactic* ordered three Ways completely, because their titles sit at different
> depths. Twelve gods are **siblings at one depth**, so a devotee of Valtor and Sessyfyn owns two
> titles exactly as deep as each other and the rule said nothing at all. It is settled by the order
> the nodes were taken &mdash; which costs nothing, because a character stores an **array** of node
> ids and an array remembers: **your first vow is the one that names you**, and a pantheon's second
> god adds miracles without changing how you stand.

> **[RULED 2026-12-13]** The **minor gods** grant no miracles, so there is no Faith node for them —
> they stay Spiritualism's business in Way of Mind, and a cult of the Winter Lady is reached from
> there. What each of the eight lends and takes is written down instead
> ([way-cards.md](way-cards.md), Spiritualism).

---

## Way of Strength — restructured  **[PROPOSED]**

### Why this Way felt the least special

The weapon-type problem was the easy half, and it was fixed: the world lists fifteen specializations
and eight of them are *a weapon type*, which the engine already handles through an item's Strike line,
so Sword, Two-handed, Polearm, Dagger, Blunt, Crossbow, Musket and Unarmed were one branch written
eight times. **Roles work where weapons do not** — a Knight and an Infantryman fight differently
whatever they are holding.

Twelve roles later it still read flatter than the other three Ways, and the audit says why. Four
reasons, and none of them is about the names:

1. **Every other Way owns a noun the engine treats specially.** Mind has spell slots and formulas,
   Shade has conditions and the fate deck, Faith has gods and miracles. Strength's nouns are **Strike,
   Defend and Move**, which every character in the game already has. So the natural reward for a
   Strength node is *more of what everyone does*, which is precisely the **+2 trap**
   [leveling.md](leveling.md) §5a.4 exists to prevent.
2. **The resource list was written from Mind and Shade.** It had no entry for a mount, for open
   ground, or for giving up your weapon — three of the most vivid things a fighter can pay. **Our
   vocabulary for this Way was thinner than the Way is**, so half its prices had to be written as
   prose, and prose cannot be checked. Three resources are added in §5a.1 for it.
3. **Strength had no tree.** All twelve were siblings, so the writing rule had to separate twelve
   nodes at once — which is what piled **four of them onto Reactions**.
4. **Strength had no Control node**, in the one Way where grabbing, tripping and shoving people is the
   obvious thing to do. Every other Way had one.

### The fix: one unclaimed lever each

Here is the thing the audit did not expect. **Strength is the Way with the most unclaimed mechanics**,
not the fewest — it only reads flat because nobody had claimed them. Every rule in this list already
exists in core-rules, was written for another reason, and belonged to no node:

| Role | The lever it owns outright |
|---|---|
| **Infantry** | **Adjacency** — the only build in the game that gets better for standing beside someone |
| **Guardian** | **Block**, and the Defend-primary that covers every attack until your next turn (§3) |
| **Ironclad** | **Armour and Overloaded** — carrying past the limit on purpose |
| **Artillerist** | **Blast against Aimed**, and cover (§11) |
| **Tactician** | **Other people's turns** |
| **Executioner** | **The Wound threshold** — 5 or more damage from a single hit (§8) |
| **Knight** | **The mount**, and reach: *Move, then Strike* |
| **Berserker** | **The deck burning down** |
| **Musketeer** | **The loaded state** — a turn spent before the fight, carried into it |
| **Gladiator** | **Being the target** |
| **Street Fighter** | **Two empty hands**, and what you do with them: grapple, trip, shove |
| **Bodyguard** | **Somebody else's position** |

> **A Strength role is special when it owns a rule, not a number.** A bigger Strike is the same build
> twelve times; the only build that can cross the Wound line, or the only one that is better for having
> a friend nearby, cannot be confused with anything.

The two best of these cost nothing to write:

- **Executioner owns the Wound threshold.** Core-rules §8 already says a hit of 5 or more causes a
  Wound — a card shuffled into the target's own deck that cannot be played. **Nothing in the game is
  built around crossing that line.** A role whose whole job is to cross it is instantly legible, and
  it is *why* he holds nothing back.
- **Ironclad owns armour.** Simulation already established that flat armour **cancels** small hits
  rather than reducing them — at Strike 2 against armour 1, half of every hit is gone before fate is
  drawn ([design-direction.md](archive/design-direction.md)). A role built on *the many cannot hurt me* is
  mechanically real and already measured, and the price is written on the node: you carry the armoury,
  and **Overloaded** costs 2 stamina for it.

### The twelve

| Node | Leans on | Pays in | Absorbs |
|---|---|---|---|
| **Infantry** | Position | **An ally** — alone it is an ordinary fighter | Formation, Polearm |
| **Guardian** | Reactions | **A slot kept free** — a hand that will never cast | Protection, Shield |
| **Ironclad** ✱ | Deck shape | **Weight** — over the limit on purpose, and Overloaded for it | *(new)* |
| **Artillerist** | Position | **Ground** — immobile while it fires | Artillerists, Sappers |
| **Tactician** | Support | **Halves** — your secondaries go on their turn, not your damage | *(new)* |
| **Executioner** | Tempo | **Halves** — nothing held back: no Move, no Ready, both hands on the swing | Two-handed, Blunt |
| **Knight** | Position | **Gear you can lose** — a mount, and the room to use it | Cavalry, Sword |
| **Berserker** | Deck shape | **Spent** — the rage burns cards for the fight, and it cannot defend | Berserkers |
| **Musketeer** | Preparation | **Range** — nothing at all up close | Musketeers, Crossbow |
| **Gladiator** | Reactions | **Health** — paid to be the target, and duly hit | Gladiators |
| **Street Fighter** | Control | **A weapon's value** — none at all, and both hands always free | Unarmed |
| **Bodyguard** ✱ | Reactions | **Ground** — you stand where your ward stands | *(new)* |

✱ **Ironclad is new and Vanguard is gone.** Vanguard was *Tempo / first in, and takes what that
costs*, which is a sentence rather than a cost — "goes first" is initiative, which no node owns and
which the Tempo axis already covers. **Ironclad replaces it** because armour, weight and Overloaded
were three live rules with no node, and they make one build rather than three.

**Street Fighter moves from Reactions to Control**, which fixes two things with one change: it takes
Reactions down from four nodes to three, and it fills the Control gap. The move is also more honest
about what the role is — the point of two empty hands is not that you react, it is **what you can do
to someone with them.** Grapple, trip and shove are conditions, and conditions are Control.

**Dagger specialists** are not here: a knife fighter is Way of Shade, and the Thief and Assassin nodes
already carry it.

**Gladiator and Bodyguard are mirrors.** Both react; the difference is *whose* being hit triggers
them. A Gladiator is paid to be the target and a Bodyguard is paid never to be, so the two cannot
share a card between them.

**Tactician brings the seventh axis.** Helping an ally is not any of the six — it is not your tempo,
your position or your reactions, it is theirs. **Support** is what you spend your turn on when the
payoff lands on somebody else's. Infantry is next to it but is not it: Infantry wants an ally beside
it, Tactician makes the ally better.

### The shape

Strength's second tree, and the same rule holds as for Shade — **every sibling set differs on both
coordinates**, not merely on the cell:

```
  STRENGTH              (Position    / weight)
  ├─ INFANTRY           (Position    / an ally)
  │  ├─ GUARDIAN        (Reactions   / a slot kept free)
  │  ├─ IRONCLAD        (Deck shape  / weight)
  │  ├─ ARTILLERIST     (Position    / ground)
  │  └─ TACTICIAN       (Support     / halves)
  ├─ EXECUTIONER        (Tempo       / halves)
  │  ├─ KNIGHT          (Position    / gear you can lose)
  │  ├─ BERSERKER       (Deck shape  / Spent)
  │  └─ MUSKETEER       (Preparation / range)
  └─ GLADIATOR          (Reactions   / Health)
     ├─ STREET FIGHTER  (Control     / a weapon's value)
     └─ BODYGUARD       (Reactions   / ground)
```

| Siblings | Axes | Resources |
|---|---|---|
| Infantry, Executioner, Gladiator | Position, Tempo, Reactions | an ally, halves, Health |
| Guardian, Ironclad, Artillerist, Tactician | Reactions, Deck shape, Position, Support | a slot, weight, ground, halves |
| Knight, Berserker, Musketeer | Position, Deck shape, Preparation | gear, Spent, range |
| Street Fighter, Bodyguard | Control, Reactions | a weapon's value, ground |

### Cross edges: two  **[PROPOSED]**

| Edge | Matches on | Reads as |
|---|---|---|
| **Guardian → Bodyguard** | axis, *Reactions* | the same job narrowed from a line to one person — the hand kept free becomes the ground you will not leave |
| **Ironclad → Berserker** | axis, *Deck shape* | the armour stops being protection and becomes permission |

Both are tier 2 to tier 2. **Street Fighter and Tactician have none**, for the same reason Assassin
has none in Shade: *a weapon's value*, *Support* and *halves* are unshared at that tier, so those two
are reachable only down their own branches.

The test permits two more — Artillerist ↔ Bodyguard on *ground*, Knight ↔ Artillerist on *Position*
— and both are declined on fiction: a gun crew is not a career path to a bodyguard. **The test is a
floor, not a mandate.**

### What the trunk is

The three trunk nodes are **how you stand, how you strike, and who you fight in front of** — the line,
the kill, the crowd. Each is the broadest version of its branch, which is what a trunk should be, and
the fan is uneven on purpose: four hang off the line because a line has more jobs in it than a duel
does.

Twelve nodes: three on Position, three on Reactions, two on Deck shape, and one each on Tempo,
Preparation, Control and Support. Reactions came down from four, Control came up from nothing, and
all seven axes are covered.

> **[FIXED 2026-11-01] The Way root paid in *halves*, and so does Way of Shade.** The two are
> siblings off the root, so that is the sibling rule broken at the very top of the graph — and both
> documents wrote it independently, which is how it survived two restructures unnoticed. The graph
> validator found it the first time it ran against node data rather than prose.
>
> **Strength is the one that moves**, because [leveling.md](leveling.md) §5a names halves as Shade's
> price *by contrast with this Way*: *"your cards spend their secondary on Move far more often than
> Strength's do"*. Strength pays in **weight** instead, which is the lever
> [specializations.md](specializations.md) already said this Way had and nobody had spent — armour,
> the kit, the carry limit, Overloaded. It also reads better: a Way with both hands on the swing is
> not a Way that spends its halves on Move.
>
> The two still share the **axis**, Position, which the validator reports as a warning and which is
> left standing: a Way root is the broadest version of its branch, and two Ways may both be about
> where you are without being the same build.

### Block, since Guardian's lever rests on it

**Block** is fully specified already, in its own subsection of core-rules §4. (So was **Brace**,
until it was removed on 2026-12-11.) Two earlier `[OPEN]` flags here claimed otherwise
and were simply wrong.

#### Block that reaches somebody else  **[BUILT 2026-11-01]**

> **Block is the one defensive number a card can hand to another character**, and four pieces of
> content were waiting on that: *Lock Shields* (then *Shield Wall*), *Shoulder to Shoulder*, *No Step Back* and
> *The Shield Line*. Three of them are a whole Way's thesis — Infantry, Valtor and Vax are the same
> idea stated three ways, which is that **standing next to somebody should be worth something.**
>
> It needed no new rule, and that is the interesting part. **Highest wins and the longer duration
> survives** has settled Block since the first Defend was resolved, and the only honest way to give
> it to an ally is to settle it identically — otherwise a card handing someone Block 1 would
> downgrade the Block 3 they were already holding, and a one-shot grant would shorten a round-long
> stance. So the grant is the same four lines applied to a set of actors rather than to one.
>
> **Allies only, and that needs no field**: Block is protection, and there is no card in the game
> that protects an enemy. The amount and the reach come from the step's `param` and `area`, which is
> the pair a Blast already uses — *every ally within 2* is the same shape of statement as
> *everything within 2* and should not need a second vocabulary.
>
> *The Shield Line* is still blocked, now on two unrelated things: its price scales with the line it
> covers, and its amount is the caster's own **armour** rather than a number on the card. The old
> single-string column hid that; a list does not.

**Block is in good shape, and it is the right lever to hand a node.** The division it draws is the
useful one: **armour is what you wear and Block is what you do.** Armour is flat, permanent and
passive; Block comes from a verb, costs a half, and expires. That is exactly what keeps a Guardian
from being *a fighter with more armour*, which is the failure this Way was most at risk of.

The three durations are the good part, and they were settled by simulation rather than taste:

| Played as | Covers | |
|---|---|---|
| **Primary** | every attack until your next turn | worth **+3.3 points of win rate** in the hardest fight ([design-direction.md](archive/design-direction.md)) |
| **Secondary** | the next attack | a one-off |
| **Reaction** | the attack that triggered it | a one-off, on somebody else's turn |

The cost decides the coverage, which is the cleanest shape a mechanic can have.

**Brace is gone** (core-rules §3, **[RULED 2026-12-11]**): every card prints a reaction, and one that
cannot answer is kept. It was never a lever. A node that Braced *harder* would have been a bigger
number on a thing every character had, the +2 trap exactly, and that stands for anything universal:
it **must not** become anybody's identity.

### Proposed: the Guardian's Signature

> **[SUPERSEDED 2026-12-27]** Only a bonus group caps stacking now, so every character's Blocks add
> (core-rules §4) and *highest-wins* below is history. *The Wall* became a duration rule instead:
> **every Block your own actions raise on you holds until the start of your next turn**, so a Defend
> secondary lasts as long as a primary. It keeps the shape argued for here, a tempo decision that is
> the Guardian's alone, and still adds no number.

Block carries one universal restriction, and it is the only place in the defensive rules where an
exception would be felt immediately:

> **Blocks from different sources don't stack. If you have more than one, use the highest.**

So:

> **The Guardian's Blocks stack.** They are the one exception to highest-wins.

That is **Signature shape 9** — *a bonus group only you may stack in* ([leveling.md](leveling.md)
§5a.4) — and it earns the slot on every test. It is one sentence. It adds no number and no keyword. It
cannot be handed to a sibling, because Ironclad, Artillerist and Tactician would each rather have
almost anything else, so it passes the **swap test**. And it changes what a Guardian *does* with a
turn rather than how big their shield is: a shield's Defend and a card's Defend secondary become worth
holding at the same time, which is a decision nobody else at the table has.

It also has a natural ceiling, which is why it is safe to give away: Block is cleared at the start of
your turn, so stacking is bounded by how many defensive halves you can spend in one round, and every
one of them is a half not spent attacking. The Guardian pays in **a slot kept free** and now in tempo
as well, which is the shape the node always claimed.

> **[DONE 2026-12-13]** The world document's Strength chapter now lists the twelve built titles, and
> its weapon types as trainings.

---

## What this list turns up

1. **Three Mind schools and all of priest magic price themselves in an obligation** — a debt to the
   elves, a pact with a god, vows. That was the one genuinely missing mechanic; it is now written
   ([leveling.md](leveling.md) §4), and the vows turned out to be large enough that priest magic
   became **Way of Faith** and the obligation its entrance fee. It also carries Necromancy's bound
   Taint and the Dream Guild debt proposed for Way of Shade: one mechanic, four jobs.
2. **Spell-slot cost is already written**: formula strength 1–5.
3. **`Armborstspecialister` appeared twice** in the world document. Counted once.
4. **All four Ways are twelve nodes wide.** The world document's own tally was 15 Strength *weapon
   types*, 12 Shade, and 13 for Mind only if ritual magic counts. Strength became **12 roles**, Shade
   **12** after three professions were demoted and one weapon absorbed, Mind **12** once Divination
   and Ward Magic replaced the overloaded Priest node, and Faith is **12 gods across 6 religions**.
   Ritual magic, household magic and the four crafts sit outside the count because they are not
   fighting identities (finding 5) &mdash; and ritual magic has content now without changing that:
   four rituals that lift permanent injuries, none of which is a thing you do in a fight.
5. **The crafts are probably not major nodes at all.** Brewer, Smith, Jeweller, Orator, Spy, Fence
   and Politician are about what you do *between* fights, and a major node is a fighting identity.
   Since **skills live on minor nodes** ([leveling.md](leveling.md) §4), these are most likely
   clusters of ordinary nodes along a branch rather than titles of their own — which also gives the
   nodes between the titles something to be.

---

# Review: the axis is the aisle, not the item

Three devices are meant to keep these nodes apart: the **axis**, the **resource**, and the writing
rule in [leveling.md](leveling.md) §5a — *siblings lean on different axes and pay in different
resources*. Auditing the list above against that rule is the first time it has been tested, and it
found both a weakness in the device and two outright breaches.

## 1. The axis cannot carry it alone

Forty-seven of these nodes fight, across four Ways. Seven axes:

| Axis | At the audit | Now |
|---|---|---|
| **Position** | 9 | 8 |
| **Reactions** | 6 | 8 |
| **Preparation** | 4 | 8 |
| **Control** | 3 | 7 |
| **Deck shape** | 3 | 7 |
| **Support** | 1 | 5 |
| **Tempo** | 6 | 4 |
| | **32** | **47** |

Nine nodes "leaned on Position". Tell a player that and they have learned nearly nothing: it is the
aisle, not the item. **With 47 nodes and 7 axes the pigeonhole principle alone guarantees
collisions**, so no amount of care in writing the axis column will separate these builds. The axis
says which lever a build pulls; it was never going to say what the build *is*.

What the histogram turned out to be good for is finding **missing** nodes, which is not what it was
built to do. Every one of the five additions above was found this way:

| Gap the histogram showed | What filled it |
|---|---|
| **Support** had one node anywhere — the Tactician, in the Way where helping an ally is incidental | **Divinator** in Mind, **Scout** in Shade; Support is now one or two per Way |
| **Preparation** was defined as "spell slots", so it could exist in only one Way | widened to *anything decided before it matters*; Trapmaker, Musketeer and Burglar moved onto it |
| **Way of Mind had no Reactions node at all** — eleven schools, none that acted on another creature's turn | **Ward Magic** |
| **Control** sat at 3 and might have been narrow or merely unexamined | unexamined: Faith took it to 6 — obedience, trickery and poison are all interference in someone else's choices — and Strength to 7, because grappling people was missing from the Way that does it with its hands |
| **Way of Strength had no Control node** and four on Reactions, because it had no tree and all twelve were siblings | a tree, and **Street Fighter** moved to Control: what two empty hands are *for* is grabbing somebody |

The spread went from 9:1 at its worst to **8:4** — flat enough that no axis is now either a dumping
ground or an empty shelf, and four of the seven sit within one node of each other. That is the
histogram's whole job, and it is done; from here the work is Signatures, which no count can check.

One last thing it turned up, and the only one that was about the **rules** rather than the roster: the
resource list in §5a.1 was written out of Mind and Shade, so it had no word for a mount, for open
ground, or for giving up your weapon. Way of Strength's prices came out as prose because of it, and
prose cannot be sorted. **When a Way's costs keep arriving as sentences, suspect the vocabulary before
the Way.**

Two of the re-homings above came straight out of the count. **Preparation was defined as "spell
slots"**, which confined it to Way of Mind and left Position carrying every build that was really
about deciding early: a Trapmaker's whole identity is turns spent before anyone arrives, and a loaded
gun is a turn you already spent. Widening Preparation to *anything decided before it matters*
([leveling.md](leveling.md) §5a) moved two nodes off the overloaded axis and gave two Ways access to
one they could not previously reach.

## 2. The writing rule was already broken, twice

Normalising the **Pays in** column into a closed set of resources turns up two pairs that are the
same node written twice:

| | Axis | Pays in | |
|---|---|---|---|
| **Pistolier** (Shade) | Tempo | Reloading | ← identical |
| **Musketeer** (Strength) | Tempo | Reloading | ← identical |
| **Acrobat** (Shade) | Position | Carries nothing heavy | ← identical |
| **Skirmisher** (Strength) | Position | Carries nothing heavy | ← identical |

Both pairs were legal under the writing rule as written, because the rule only compares **siblings**
and these sit in different Ways. Both are nonetheless indefensible: a player choosing between Ways
reads the whole list, and finding the same build in two chapters tells them the Ways are decoration.
Skirmisher is deleted, Musketeer re-homed, and Pistolier — which caused both halves of the first
pair — absorbed into Assassin when Way of Shade was restructured.

The useful part is *how* they were found. They were not spotted by reading; they were spotted by
writing the two columns as a pair and sorting. **That is a check a machine can run**, and it is the
first device below.

## 3. Uniqueness is local, except when it is not

A node deep in a branch inherits everything above it. Assassin does not need to be distinguishable
from Artillerist — nobody will ever compare them, because reaching one means not having walked to the
other. It needs to be distinguishable from **Burglar and Cutpurse**, the nodes it is actually weighed
against on the level-up where it appears.

So uniqueness is a **sibling** property, and the demand it places on content is far smaller than
thirty-one-way distinctness. Two sets with teeth:

- **Hard rule — siblings.** Nodes sharing a predecessor must occupy different cells. Violation is a
  content bug and the graph validator should refuse it ([leveling.md](leveling.md) §8).
- **Hard rule — cross edges.** An edge between branches must arrive **at a title**, never at
  another branch's minor nodes, and its cell must match the source's on **exactly one** half
  ([leveling.md](leveling.md) §1). Both halves is the same build; neither is an arbitrary jump. The
  cell therefore does a second job it was not built for: it decides which shortcuts through a Way
  are legal.
- **Warning — a whole Way.** A repeated cell inside one Way is allowed but suspicious; across Ways it
  is what the two pairs above were. Worth a warning, not a refusal.

## 4. Where the identity actually lives

If the axis is the aisle, the **Signature** is the item — and it is the one part of the six that has
not been written for a single node yet ([leveling.md](leveling.md) §5a). That is the real finding of
this review: **the uniqueness problem and the Signature gap are the same problem.** Everything else
on a major node is a label.

Four devices are now in §5a to make Signatures hard to confuse, in the order they cost to apply:

| Device | What it is |
|---|---|
| **The cell** | (axis, resource) as a pair, from closed lists. Mechanical, sortable, and it caught both breaches above. |
| **The swap test** | Offer the Signature to a sibling. If it would work there, it is not a signature. |
| **One thing you give up** | Every major node subtracts something in rules. Additions stack and blur; subtractions do not. |
| **Signature shapes** | Ten kinds of thing a Signature can be, two per Way. Stops a Way from being ten cards that all add +2. |

The third is the one with the most leverage and the least writing. The two most vivid nodes on this
whole list are **Berserker** (cannot defend) and **Street Fighter** (no weapon value at all), and
both are vivid for the same reason: you can describe them by what they have given up. Nobody confuses
a build that cannot do something.

#### [MEASURED] The first row of the exchange-rate table

The Duellist is the first node whose *"one thing you give up"* was priced instead of chosen, and the
first attempt was wrong by a factor of ten. The proposal was **no armour** for ⚔ Strike on the
secondary. Against the published encounters (5 seeds × 4000 fights):

| | 4 spears | 5 spears | 4 mixed |
|---|---|---|---|
| Leather, plain deck | 89.9% | 67.0% | 40.4% |
| **No armour**, plain deck | 72.1% | 40.6% | **10.2%** |
| No armour, **1** double-strike | 74.0% | 43.2% | 12.4% |
| No armour, **3** double-strikes | 73.8% | 45.0% | 12.7% |

**Armour is worth about 30 points and a double-strike card buys back 2 to 6.** No restriction built
on armour can balance that. Worse, the curve **peaks at two and falls**: each double-strike replaces
a plain Strike, and a −1 secondary is a weak half, so the third one costs more than it brings.

So the cheaper currencies were measured too (3 seeds × 3000 fights), against the same baseline:

| What the node gives up | 4 spears | 5 spears | 4 mixed |
|---|---|---|---|
| **a card of hand size** | −6.1 | −9.9 | −8.2 |
| **the shield** | −1.8 | −0.8 | −0.4 |
| the ⚡ Sidestep | −1.2 | −1.7 | +1.0 |

**The shield is the right price and one card is the right amount.** *No shield, one double-strike*
lands at **−1.0 / +1.9 / +4.1** against the baseline: level in the easy fights and ahead where it
matters, which is what a specialization should look like. Two is too many (+5.2 on the Deadly
encounter). It also reads correctly — a duellist fights with a blade and a free hand — and it gives
Way of Shade a resource the Way did not have.

> **Two findings that were not the question.** **Hand size is the most expensive stat measured
> anywhere in this project** at 6–10 points a card, which is worth remembering before anything
> offers one.
>
> > **[REMEASURED 2026-11-12] And it got dearer, not cheaper.** That 6–10 was measured while *your
> > action deck was your stamina*, when a big hand bought earlier exhaustion and the curve
> > saturated. Drawing is free under core-rules §8 now, so the drawback is gone and the curve
> > *accelerates*: **+9.6 / +11.9 / +11.1** for the fifth, sixth and seventh card on the Deadly
> > encounter. The sentence above is more true than when it was written, which is why
> > [leveling.md](leveling.md) §4 prints the reward with a **price** and a **cap of 7** rather than
> > printing it plainly. And **a shield is worth almost nothing** (0.4–1.8) — against a Buckler at 6 gold and a
> Longsword at 15, that is a catalogue problem rather than a node problem
> ([equipment.md](equipment.md) §12).
>
> > **[MEASURED 2026-12-12] Not any more.** Since every reaction fires and stacks, a shield is worth
> > **+1 to +6**, rising with the fight ([../sim/analysis-2026-12-12.md](../sim/analysis-2026-12-12.md)
> > §2). So the Duellist's *no shield, one double-strike* gave up more than the table above priced.
>
> > **[REMEASURED 2026-12-13] And the trade still holds.** No shield now costs **−3.9 / −5.0 /
> > −3.8**, and one double-strike buys it back at **+2.9 / +5.1 / +0.5** against Leather and a
> > shield; two is **+12.6** on five spears, too many as before. (Measured with the hand topped up
> > as your own turn begins, which the simulation had been leaving out.)
> > ([../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md)). **Built:** the Duellist
> > refuses a shield in any slot it would be used from, and its node grants *Off-Hand Blow*.

#### Three more devices, and one of them solves a different problem

| Device | What it is |
|---|---|
| **A different distribution** | The build's randomness has a different *shape*, not a different size. The **Gambler** draws two fate cards and adds both — *variance, not advantage*; **Shadow Magic** fills its deck with Wilds, which takes variance out and replaces it with surges; **Divination** reorders what is coming. Three nodes already live here and nobody had named it. Memorable at the table because players describe it unprompted: *the gambler's hits are wild*. |
| **A deck of its own** | The node brings a pile nobody else has. **Shadow Magic** is the first — a Wild sends you to the **Wild Magic deck** — and ideas.md's *Lair deck* is the second. Unmistakable, because the build physically occupies more of the table than anyone else's. |
| **The shape of its halves** | Not what a card does but what its **rows** say. A **Duellist** whose cards carry ⚔ Strike on the *secondary* is a build whose weak half is still a weapon, and no feature or signature is needed to say so — the deck says it. |

> **And one device that answers a question the other six do not ask.** Every device above
> distinguishes **nodes** from each other. None of them helps two characters who took the *same*
> node feel different — two Elemental mages are mechanically identical, and the Way with twelve
> schools is the Way where that is most likely to happen.
>
> **A sub-specialization fixes that, and it needs no new machinery.** An elementalist picks **one
> element** and is closed out of the others for good: `exclusive: "element"` with the element as the
> `creed` ([leveling.md](leveling.md) §3). That is the Way of Faith nested group with its second
> user and its first that is not a god — exactly the generality §3 was built for.
>
> It also supplies a rule that was already overdue. *Wall of the Sphere* and *The Sphere Entire* both
> read *"a line of **your element**"* ([way-cards.md](way-cards.md) §3.4) and **nothing anywhere said
> how an elementalist came to have one.** The Signature was leaning on a choice the rules never
> offered.
>
> The pattern generalises past Elemental: any node with flavours rather than one identity can split
> this way, and the test is whether the flavours are **mutually exclusive in the fiction**. Twelve
> gods already are. Five elements are. A Thief's choice of tools is not.

## Open

- **Answered:** the deity exclusive group. It is the `faith` **family**, its members are the twelve
  gods of Way of Faith, and the sub-group is the **religion** — which is all the theology the rules
  need, since a god's restrictiveness then falls out of how many gods its religion has
  ([leveling.md](leveling.md) §3). Each god grants its own short miracle list, exactly as the world
  says priest magic is *"a school according to their religion"*.
- **Answered by the build (2026-12-13):** Spy, Fence and Politician are **minor nodes**, under Scout,
  Thief and Duellist (`shade.scout.spy`, `shade.thief.fence`, `shade.duellist.politician`), and
  **Bard stays a title**, priced in someone else's turn, because *Heckle* gives it a fight to be in.
  The restructure table above was carried out as written.
- **Answered:** how two characters on the **same** node differ — a sub-specialization on an
  exclusive sub-choice, the elements being the first (§4). It needs no new mechanism, and it closes
  the *"your element"* promise that two Elemental Signatures were already making.
- **[RULED 2026-12-13]** **The Duellist's Strike-on-secondary identity is one card, and it is built.**
  Re-measured once shields started stacking (above, and
  [../sim/analysis-2026-12-13.md](../sim/analysis-2026-12-13.md)): no shield and **one**
  *Off-Hand Blow* lands level with Leather and a shield, and two is too many. The node grants the
  card and the engine refuses the Duellist a shield. The original question, kept:
  A card with ⚔ Strike on its secondary is the strongest kind of card in the game — the simulation
  found **one** such card shortens a fight by a full round (core-rules §3), which is why
  *Off-Hand Blow* carries a **−1** and why these are meant to be earned. "More of them" is therefore
  a large claim: it probably wants each at a penalty, or a cap on how many a deck may hold, and it
  wants a sim run before either number is chosen.
- **[RULED 2026-12-13] The world's five elements**: Air, Water, Earth, Fire and Ether, as Firma
  names them. The engine's old four folded in: **frost is Water's cold side and storm is Air's**,
  and *Flesh of the Earth* is Earth's. An elementalist swears to one through **five minor nodes
  after Elemental Magic** (*Sworn to Fire* and the rest), `exclusive: "element"`, which closes the
  other four for good; the Sign nodes stay open to everyone, so Rain and Lightning still combine.
  **What the element does: your Sphere ground carries its condition**, to a figure that enters it
  or starts a turn in it, as *The Standing Flood*'s water makes you Wet. A Sworn node is a leaf,
  and not a hollow one, because the title's own Signature reads it every cast.

  | Element | Sworn node | Your Sphere ground makes a figure | Formulas of it |
  |---|---|---|---|
  | **Fire** | Sworn to Fire | **Burning 1** | Scorch, Smoke in the Lungs |
  | **Water** | Sworn to Water | **Wet** | Rain, Steam Veil, Slippery, The Standing Flood, Frost |
  | **Air** | Sworn to Air | **Stunned** | Lightning, Gust |
  | **Earth** | Sworn to Earth | **Slowed** | Flesh of the Earth |
  | **Ether** | Sworn to Ether | **Dazed** | none yet |

  **And a god's domain does not split the same way**, ruled the same day: a god is already one
  exclusive choice with its own Signature, Obedience and gift, and a sixth family would break the
  rule that the list stays short.
- **Answered by the build (2026-12-13):** each node's **Signature**. All 54 specialization titles
  carry a Signature and a Tactic in the graph (`nodes.mjs`), and the validator holds every one of
  them to it; only the four Way roots, which are doors and not specializations, have neither.
- **Answered by the build (2026-12-13):** which specializations hang off which trunk node, and how
  deep each branch runs. The graph *is* that answer, and [leveling.md](leveling.md) §7 measures it;
  the sag that measurement still finds at levels 8 and 9 is a balance item, not a missing one.
