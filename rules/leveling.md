# Leveling (Draft 0.2)

How a character grows after creation. This settles the **chassis** — what a level-up is, what it can
give, and how the pieces are stored. **[UPDATED 2026-12-31]** The **content** — which specializations
a Way offers and what each node hands out — is built: the nodes are in the game's content
(`module/content/nodes.mjs`), and a player reads them in the handbook's chapter 9 and on the titles
and specializations reference pages.

Three questions elsewhere were waiting on this one: where Strike-on-secondary cards come from
([core-rules.md](core-rules.md) §3), the action deck's grow and prune rules (§8), and where rest
tokens come from (§8). All three are answered here.

**The content a node hands out** — the cards, the spells and the miracles themselves — is in
[way-cards.md](way-cards.md), which holds the value bands, the cost ladder, the spell format and a
draft Signature for each of the 48 major nodes.

---

### Approach features

Might Mastery, Agility Mastery, Shadow Mastery, Wits Mastery, Lore Mastery and Presence Mastery each add one to their named approach when you play it, including a zero: once per attempt, however many cards show it. Each copy stacks. Advancement awards the same feature for each mastery grant, and a node's older `expertise` grant is one more Mastery. Only features sharing a named group compete for the same bonus.

## 1. One graph, one root

Every character stands on the same **root node**, and the root points at the four Ways. Levelling up
means **taking a node you can reach.**

```
                                        ┌─ Cutpurse ── …
                        ┌─ THIEF ───────┼─ Burglar ─── …
                        │               └─ ASSASSIN ── …
          ┌─ SHADE ──●──●──●────────────┤
          │          1  2  3            ├─ SCOUT ───── …
          ├─ STRENGTH ── …              └─ DUELLIST ── …
  ROOT ───┼
          ├─ MIND ───── …
          │                             ┌─ VALTOR ──── …
          └─ FAITH ─────────────────────┼─ THE PURPLE …
                                        └─ … twelve gods
```

**Way of Faith is shaped differently on purpose.** Shade is narrow and deep — three titles off the
trunk, nine behind them. Faith fans out to twelve gods at once, because in that Way the first choice
*is* the content, and it is the only Way whose first step shuts doors permanently
([specializations.md](specializations.md)).

- A **node** is one level-up. Taking it is the level.
- An **edge** says which nodes a node opens up.
- A **specialization node** gives you a title as well as its reward.

The graph is not a ladder with a fixed top. **Its shape dictates how many levels there are**, so
adding depth is a content question, not a rules change.

### Decisions about the shape  **[DECIDED 2026-11-01]**

- **More than one minor node between majors.** A branch is not a chain of titles with a step between
  them: two or three ordinary nodes separate each major node from the next. That is what gives the
  minor nodes something to be — [specializations.md](specializations.md) finding 5 wants the crafts
  (Brewer, Smith, Spy, Fence, Politician) to be *clusters along a branch* rather than titles, and
  this is the room for them.

- **[FOUND IN CODE 2026-11-01, FIXED 2026-11-02] Spell slots were the one reward nobody counted.**
  Ten nodes in 193 granted one, four of those on two gods' branches, so a caster who stayed in their
  own Way topped out at **4** (Way of Mind) or **2** (Way of Faith) against lists written to
  strength 5: thirty-seven spells unpreparable, and four titles granting a Signature their holder
  could not cast. **A slot now sits on each of the three trunk nodes of both casting Ways**, which
  is the only place a slot reaches every caster of a Way rather than one school or one priest, and
  every caster holds five when their list arrives. The measurement, the fix and what it leaves open
  are in [way-cards.md](way-cards.md) §1.4.

- **The pool is the default; about one minor node in three is bespoke.** Two of every three minor
  nodes grant something already written — a card from the **common pool** or the **Way pool**
  ([way-cards.md](way-cards.md) §3), or one of §4's generic rewards: a prune, a training, a know-how,
  Health, a rest token. The third gives content written for that node and nowhere else —
  a specific card, a feature, a formula.

  **The ratio is a content budget**, and it is the difference between a shippable graph and a stalled
  one. Around 120 minor nodes at two or three per edge means **about 40 bespoke pieces** instead of
  120, which is the same order as the 48 Signatures already drafted. The pools are already sized for
  it: six common cards plus a Way's thirteen or fourteen is about twenty, against about twenty pool
  nodes per Way — and the slack goes to the generic rewards, which cost nothing to write at all.

  > **[2026-11-01] The budget is a ceiling on the COUNT, and the validator now says so.** The graph
  > has **140 minor nodes and 29 bespoke** ones, which is a little over one in five rather than one
  > in three — because the twenty-four menu nodes behind the schools and the gods (§4a) all draw
  > from a pool by definition, so adding them could only push the share down. Nothing bespoke was
  > removed to get there. What the check enforces is the number the paragraph above actually sizes:
  > **bespoke pieces, against a budget of about forty**, with the share recorded rather than banded,
  > so a share that fell because content was *deleted* would still have to be explained.

  > **Put the bespoke node last on the edge.** A run up to a title should start ordinary and end
  > sounding like the title. A node written for the branch, sitting immediately before the branch's
  > name, is also a second gate — the cheap half of §5a's *depth takes commitment*.

### 4a. A node may grant a *choice* from a school's or a god's list  **[BUILT 2026-11-01]**

> **A pool larger than the nodes that draw on it is a menu nobody can order from.**

§4's reward list is one thing per node, named: *a specific card, a feature, a formula*. That is the
right shape for a card pool, where a Way's thirteen cards meet about twenty pool nodes. It is the
wrong shape for a spell list: the twelve schools and twelve gods hold **147 formulas and miracles**
([way-cards.md](way-cards.md) §3.4, §3.5), a school branch has three nodes, and naming one formula
per node left **ninety-five of them written down and on no node at all**.

So a node may name a **source** instead of a spell:

```js
{ id: "mind.poison.shelf", name: "The Apothecary's Shelf", after: ["mind.poison"],
  grants: { choose: { from: "Poison" } } }
```

| | |
|---|---|
| What the player gets | **one** formula or miracle of their choice from that source's list, unprepared |
| What it costs | the level, and the school's own price when they prepare it |
| What is offered | everything from that source they do not already know, cheapest first |
| Nothing left to teach | the node says so rather than charging a level for a duplicate |
| A source nobody wrote | a **graph fault**, refused at assembly (§8) |

**Twenty-six of these exist, one behind every school, every god and each martial Way**, and they sit immediately
behind the title rather than deeper in: §3.4 argues the bottom of a school's ladder from a caster's
*first day* with the school, and a node three steps further in would be arguing about their fourth.
Nine of them are the first thing behind their title at all — the level-8 schools were leaves, so
you arrived, took the Signature, and the school had nothing else in it.

> **[RULED 2026-12-13] One source is not a name: `sworn`.** *Ordination* is open to all twelve gods,
> so it cannot name a list. `choose: { from: "sworn" }` resolves against the character's own vows
> and offers the miracles of the god they serve (both gods' lists for a priest of two of The Five).
> It is the one menu node that sits behind no single title, and it is how an order-route priest
> gets a second miracle by level 8 (way-cards §2.4).


> **[BUILT 2026-11-07] Twenty-six now, because the sentence above about card pools expired.**
>
> This section says a named grant is *the right shape for a card pool, where a Way's thirteen cards
> meet about twenty pool nodes.* Asked of the content for the first time: the martial pools hold
> **35** cards and **21 of them are on no node at all** — four of the six common, nine of the
> fourteen Shade, eight of the fifteen Strength. Six in ten, which is the condition the first
> paragraph of this section describes: *a pool larger than the nodes that draw on it is a menu
> nobody can order from.*
>
> So the mechanism generalises and the reasoning does not change. Two menu nodes join the
> twenty-four — *What You Favour* behind **Shade** and *What You Lean On* behind **Warrior** — and
> the unreachable count falls from 21 to **5**. The alternative was placing twenty-one cards on
> nodes by hand, which is the rewrite this section's own argument rejects: *a menu node is one more
> node on each branch, not a rewrite of the ones there.*
>
> **Three things about the card side differ, and each one came from a rule rather than from taste.**
>
> | | |
> |---|---|
> | **It sits at level 2, not deeper** | The first draft hung each menu off all three of its Way's tier-1 titles, to land at level 6 in the middle band rather than on the trunk §5b records as the richest. Two checked rules refused it: a menu *sits directly behind the title whose list it offers*, and an edge arriving at a **minor** node from three branches is a crossing arriving past a title (§1). A Way's title is at level 1, so its first day is level 2 — which is the same argument §3.4 makes for a caster's first day with a school |
| **The top cost rung is not on a menu** | A spell menu fences itself: strength **is** the slot cost, so a caster offered a strength-5 miracle can take it and cannot cast it. **A card has no such fence** — it is playable the turn it is drawn. The dearest Shade and common cards pay Burn 1 or Spent, which way-cards §1.3 calls *a few per deck*; one card pays **Spent and Burn**, the rung §1.3 reserves at *once in a deck*. *Nothing Held Back* therefore stays under a named grant, where its branch decides when it arrives |
| **The common pool has no menu** | A menu sits behind the title whose list it offers, and the common pool is nobody's title. Its four unplaced cards are a separate and smaller gap |
>
> What is left unreachable is those five cards, and a check now names them and asserts that every
> one is one of the two declared cases — so the number can shrink but it cannot grow quietly, and
> nobody has to take the explanation on trust.

Shade has two independent choices from its pool. **What You Favour** and **What You Practise**
are both available after **Shade**. Each costs one level and offers one card the character does
not already hold. For example, an archer can learn **Pin the Shadow** and **Take the Shot** in
either order. Characters who already took **What You Favour** can still take **What You Practise**.
>
> **[FOUND 2026-11-07] And one measurement of this was wrong before it was right.** A career pass
> reported *no martial career is ever offered a menu pick, 0 of 24*, counting menus on a career's
> **cheapest route**. By that measure it is **0 of 56 titles**, casters included: no menu node is on
> any cheapest route anywhere, because all twenty-six are leaves nothing depends on. A menu is a
> level you may spend, never one you must. The real asymmetry was **availability** — Mind 12, Faith
> 12, Shade 0, Strength 0 — and that is what these two nodes fix.

> **[FOUND 2026-11-27] And the same sentence misread a Way as starved.**
>
> *No menu node is on any cheapest route* is a fact about the convention, not about a character —
> and `sim/careers_sim.py` measures careers **by** that convention, because it is what "level 8"
> means there. So the first run that could cast reported **25 of the 30 magical careers with no
> formula a simulator can resolve**, which reads as a Way with nothing in it. What it actually
> measured was a caster who had never spent a level on their own school's list.
>
> Spend one — which every one of them can do at the next level, because the menu sits directly
> behind their title — and it is **20 of 30**; Way of Faith goes from **1 of 16** to **10**
> ([../sim/analysis-2026-11-28.md](../sim/analysis-2026-11-28.md) §6). The ten still empty are a
> craft (*Engineer* has no spells at all), a school that teaches only features (*Tattoo Magic*,
> §4a's own example of why a menu is teachings rather than formulas), and eight whose lists are
> prose, allies or deck-reading — Vax's miracles are *adjacent allies* in their entirety and
> Household Magic's are rites. None of that is starvation; it is content a fight cannot see.
>
> **The lesson is about the measurement and not the graph.** A cheapest route is the right
> definition of a level for comparing branches and the wrong one for asking what a character can
> do, and anything that measures the second off the first will understate every Way whose content
> lives on a menu. `careers.json` carries each career's reachable menus now, and the simulator
> reports the route and the one extra level as separate tables.
>
> **And then the win rate did not move, which is the more interesting half.** The extra level is
> worth **+0.21 points** on the mean, and most of the careers it hands a formula to gain a
> **strength-1 or strength-2 utility spell** that the AI casts about every other fight. Two move at
> all: **Demonology**, whose menu offers *The Reckoning* at **strength 5**, gains **+7.7** and
> becomes the best magical career in the table, and **The Purple** gains **+3.6**.
>
> So a menu is worth what is **big** on it rather than what is castable on it, and the thing a
> level buys at the bottom of a school's ladder is the thing §3.4 of
> [way-cards.md](way-cards.md) says it should be: utility. That is not a gap in the graph. It is a
> gap in what a one-hero combat simulator can see, because utility here means a condition on an
> enemy or something done for an ally, and those are the two things it cannot resolve.

**Nothing already on a branch changed.** Every named grant is still the formula its branch was
written around: Rain and Lightning are still two nodes six slots apart, which is the price §1.4 of
[way-cards.md](way-cards.md) says a combo costs. A menu node is one more node on each branch, not a
rewrite of the ones there, and it is a **pool** node by definition rather than a bespoke one.

> **[RULED 2026-12-12] No: a school's spells come node by node.** Each node grants a named spell or
> a pick from the menu, so levelling keeps handing out spells and the twenty-eight named grants
> keep their meaning. A god's litany is learned the same way as a school's book, one node at a
> time. The question as it was put:
>
> **Or should a school's node hand over the whole book?** There is a reading of §1.4 —
> *prepared: in your head, or in the book*, and a miracle *costs nothing to learn, a god grants it*
> — under which taking a god gives you its whole litany at once, and the slot budget is the only
> limit. It is not obviously wrong: a spell in the book costs **0 slots**, so the book can hold what
> the budget cannot. What decided against it for now is that it would make twenty-eight existing
> node grants redundant, and a choice does not block it later.

- **Cross edges: this is a graph, not a tree.** A node may have **more than one predecessor**, so two
  branches can arrive at the same place and a hybrid is reachable without a new mechanism. The
  *Half-mage* is the standing example — a Way of Shade node that pays in **spell slots** — and it
  should be reachable from Mind as well as from the Duellist.

  What cross edges are **for** is making a path less linear: a branch you can walk only one way is a
  ladder with extra steps. What they must not become is a way round a price, which is the whole of
  the next section.

  > **Cross edges make the sibling rule stricter, not looser.** §3 of
  > [specializations.md](specializations.md) says nodes sharing a predecessor must occupy different
  > cells. With one predecessor each, that is a handful of small sets; with several, **every pair
  > sharing *any* predecessor** is a constraint, and the sets overlap. The graph validator (§8) has
  > to compute sibling pairs over all predecessors rather than walking a parent pointer, and it will
  > refuse more than a tree would.
  >
  > It also meets the exclusive groups (§3): a node reachable two ways can have one of its paths
  > closed by a creed while the other stays open, which is a feature — it means an exclusive choice
  > narrows *how* you get somewhere, not only *whether*.

### Cross edges, and what they may cross  **[DECIDED 2026-11-01]**

Not every cross edge is the same kind of thing. Three kinds, by what they cross:

| Kind | Crosses | Verdict |
|---|---|---|
| **A lattice** | nothing — two minor nodes of the same branch | **Free.** This is the kind that makes a path non-linear, and it needs no justification at all. |
| **To a title** | one specialization's branch into another's, arriving **at the title** | **Allowed**, under the test below. |
| **Past a title** | into another branch's **minor** nodes | **No.** |

> **A cross edge to a title is cheap; a cross edge past one is the leak.** A major node charges its
> own price — its subtraction, its *Pays in*, its obligation — so arriving at one by an unusual
> route changes nothing about what it costs. A **minor** node charges nothing at all, which is
> exactly why it is safe to hang pool content on and exactly why it must not be reachable from
> outside the branch it belongs to. **Acrobat's cards are behind Acrobat**, and the good reason for a
> Cutpurse to have them is that they took the node and are paying weight for it.

#### The test: exactly one half of the cell matches

A cross edge onto a title is justified when the destination shares the source's **axis** or its
**resource** (§5a.1), and not both:

| | |
|---|---|
| **both halves match** | the two nodes are the same build, which §5a.1 refuses already |
| **neither half matches** | the jump is arbitrary — the player arrives knowing nothing they learned on the way |
| **one half matches** | the edge says something: you carry one half of how you fought into a build that spends it differently |

**Cutpurse → Acrobat passes on the axis.** Cutpurse is *(Position / a slot kept free)* and Acrobat is
*(Position / weight)*: both work a crowd at arm's length, one through its pockets and one through
its gaps. *(It was Cutpurse → Gambler on Deck shape until 2026-12-27, while the Cutpurse still took
cards into its deck.)* That is a good reason rather than a shrug, and it is a reason the
validator can check.

**Sideways, not up.** A cross edge joins nodes of the **same depth**. An edge that reaches a tier-2
node from a tier-1 one is not a cross edge, it is a shortcut — and §7 rests on two level-6
characters having walked six nodes to comparable places.

#### The thing cross edges break: an exclusive choice can be laundered

`after[]` is **any one of** (§9), so a second predecessor is a second way in. Give a node behind
Valtor an edge from outside Valtor's branch and swearing to The Purple no longer closes it — the
exclusive group of §3 still *says* it does, and the graph quietly disagrees. This is the one way a
tree was safer than a graph.

> **Invariant: an exclusive node must dominate everything behind it.** Every path to a node behind
> `X` passes through `X`.

It needs no new field. §10 already asks for a node that requires **all** of its prerequisites, and
that flag is the enforcement: **a cross edge into a gated branch is legal if it requires the gate as
well.** So the rule is not quite *never* — it is *not for free*.

#### Twelve doors into one room is not a crossing  **[BUILT 2026-11-02]**

Way of Faith's four orders ([way-cards.md](way-cards.md) §2.4) hang off a node whose `after[]` lists
**all twelve gods**, because an order is open to a priest of any of them. Read naively that is eleven
cross edges, and the three rules above would forbid every one of them: they arrive past a title, and
there is no second cell for the one-half test to compare.

> **It is a confluence, not a crossing.** The rules above exist to stop content being reached past a
> door that was supposed to shut. These edges run the other way: twelve mutually exclusive doors
> leading **out** to shared ground that belongs to no god. A character comes through exactly one of
> them, the room behind is nobody's branch, and nothing is laundered because there is nothing on the
> far side that a god was guarding.

So the exception is exact and it is checked: **every predecessor belongs to one `exclusive` family,
so no character can ever hold two of them.** Add a thirteenth predecessor that is not a gated door
and the node is a crossing again, with all three rules applying.

#### A cross edge carries its own minor nodes  **[FOUND IN CODE 2026-11-01]**

Building the graph turned up a hole in the rule above. A cross edge drawn straight from one title to
another **is** a shortcut, whatever the tiers say: *Cutpurse → Gambler* as a bare edge lets a
Cutpurse take Gambler on the next level, while a Duellist walks two minor nodes to reach it. And
attaching the crossing to the far title's own lead-in minors is worse — that is handing out
Gambler's run without Gambler, which is the leak this section is about.

> **So a crossing is a short chain of its own**, two ordinary nodes between the two titles. The
> Dream Guild teaches you, and being taught takes levels.

It costs six pool nodes for Way of Shade's three crossings, and it makes the depth claim true rather
than asserted: the Cutpurse route to Acrobat runs **three levels longer** than the Duellist's, which
is right, because the Cutpurse is also a Cutpurse.

#### What each Way does with them

| Way | Cross edges | Why |
|---|---|---|
| **Shade** | Several, between branches at the same tier | The **Dream Guild** teaches across trades, and it already holds an obligation over every Thief ([specializations.md](specializations.md)) — the creditor is the reason. Three are drafted there. |
| **Strength** | Several | Technique is watched and copied on a drill field. It is also the Way that read flattest, and a lattice is the cheapest way to make twelve nodes read like an army rather than three careers. Two are drafted. |
| **Mind** ✓ | **None, and that is the design** (built 2026-11-01) | A school **is its price** ([way-cards.md](way-cards.md) §3.4). The only cross edges worth wanting in Mind would arrive at a school's *deeper* nodes — formulas without the school's cost, the forbidden kind. The school nodes themselves sit one step off a trunk you own, so they are on your frontier already. |
| **Faith** | **None** | The invariant above, applied to twelve gods. Any edge *into* a god's branch from outside it is the laundering case, so Faith's stringency is not a policy — it is what §3 was already claiming. The twelve edges *out* of the gods into `faith.ordination` are a confluence and not crossings, for the reason above. |

**Mind and Faith differ in kind, not degree.** Mind's cross edges are *pointless*: its content is
guarded by a price you pay on arrival whichever way you came. Faith's are *forbidden*: its content is
guarded by a door that shuts, and a second way in unshuts it.

## 2. Milestone

**The GM says when.** No experience points, no thresholds, no tracking. Nothing in the rules counts
XP today and nothing here starts.

## 3. Choosing a node and receiving its rewards

Each node fixes which rewards it offers. You receive its named rewards when you take it. A menu
or prune lets you choose which card, teaching, or injury it affects.

> **Your choices at a level-up are every node that a node you already own points at.**

That set is your **frontier**, and it grows as you go. Taking a node spends your level and adds that
node's own successors to what you can reach next.

Your node choice sets your direction through the graph. A node you walked past is usually still
available at a later level unless an exclusive choice closed it.

### Some choices close doors

A node may belong to an **exclusive group**. Taking any node in the group **disables every other node
in it, permanently.** Those nodes leave your frontier and never come back, and so does everything
reachable only through them.

The clearest case is a **god**, and Way of Faith is built out of twelve of them. Swearing to one is
not a step you take beside swearing to another; it is the end of that question.

#### Nested groups: the family and the creed

Way of Faith needs one thing a flat group cannot say. The exclusive unit is the **religion**, not the
god, so a devotee of The Five may come back for another of The Five — but never for a god outside it.
Two fields say that:

| Field | Holds |
|---|---|
| `exclusive` | the **family**: `"faith"` for every god |
| `creed` | the **religion** within it: `"the-five"`, `"the-grey"`, `"eternal-god"`, `"vax"` … |

> **Taking a node closes every node of the same family with a *different* creed.**

So Valtor closes The Purple, the Eternal God and all the rest, and leaves Sessyfyn, Fagar, Vulpet and
Brendan open. Nothing else changes, and **a flat group is the special case** where every node's creed
is its own — so the rule above describes both and nothing that exists needs rewriting.

The interesting consequence is that **a god's restrictiveness is content, not a rule.** A religion
with five gods is generous and a religion with one is absolute, and neither needed a flag: Firma's
local gods are *"a myriad of small religions"*, each with a single god, so swearing to Vax ends the
question as finally as swearing to the emperor's god does. Way of Faith prices that back the other way
— a lone god's branch runs deeper and its gift bends a rule no pantheon god may bend
([specializations.md](specializations.md)).

An add-on's new pantheon declares `exclusive: "faith"` and its own `creed`, and is at once correctly
exclusive with every religion that exists and every one that ever will, in both directions, without
core being touched.

This is the one thing that makes the frontier **shrink**, and the graph needs it. Everything else in
this document can be had eventually (§6); an exclusive group is where a character genuinely becomes
one thing instead of another.

> **Why a group, not a list of rivals.** A node that named every node it was incompatible with could
> not be extended: an add-on's new god would have to be written into every existing god's list,
> which means editing core content. A **named group** is mutual by construction — the add-on declares
> `exclusive: "faith"` and a creed of its own, and is at once exclusive with every religion that
> exists and every one that ever will.
>
> It is also a pattern the game already uses. Bonus groups are *same group, highest wins*; this is
> *same group, first taken wins, for good.*

## 4. What a node's reward can be

| Reward | What it does | Note |
|---|---|---|
| **Action card** | Add a card to your action deck | The deck is the main currency of progression |
| **Skill card** | Add one, or upgrade one ([skill-rules.md](archive/skill-rules.md) §8) | **[CLOSED 2026-11-13]** `grants.skill` names cards from the skill pool and deals them into the skill deck — a different deck from `card`'s, under different rules ([skill-rules.md](archive/skill-rules.md) §1). **Rung 1**, which is what §8's measurement already said: a skill check barely scales with levelling. Its users are the twelve **backgrounds**, two cards each, and they cost nothing against the reward curve because a background is not a level |
| **Skill tag** | A tag that earns advantage on a check where it fits | **[CHANGED 2026-12-25]** It replaced *training*, which raised a tool's bonus: a tag never adds a number ([approach-cards-v0.1.md](archive/approach-cards-v0.1.md), *Skill tags*) |
| **Item** | A slate, handed over outright | A craft's node **issues the item it works with** — see below |
| **A rule set aside** | One rule stops applying to you, for good | **[2026-11-16]** Three nodes grant one and all three are casting rules. **Vax**: *his miracles need no free hand, because the spiked club is the holy symbol* — the gift half of a bargain whose other half is that every miracle costs Health ([way-cards.md](way-cards.md) §3.5). **Tattoo Magic** and the **Half-mage**, where it is the Tactic rather than a gift: both set the free hand aside, and Tattoo Magic also sets aside **Silenced**, an exemption from a condition like the *Immune* an item can give ([way-cards.md](way-cards.md) §2.5). **[2026-12-27]** Two more Tactics: *The Firing Step* (Musketeer) sets aside the ranged-in-melee penalty, and *The Empty Cell* (Anchorite) makes you Immune to Burdened and Overloaded. **[2026-12-29]** Three more the engine plays: *The Crowd Wants Blood* (Gladiator) sets the serious hit aside for Parry and Block against an adjacent attacker, *Never Where You Looked* (Thief) leaves Off-Balance an enemy whose attack on you missed or did nothing, and *The Drum Does Not Stop* (Valtor) takes Defend and Block halves and the Block and Parry reactions away. **[2026-12-30]** And thirty-one by name: a title's `rules` list names the Tactics the engine plays (`CARDRPG.tacticRules`), each read in one place ([way-cards.md](way-cards.md) §2.5) |

> **Trained and issued.**  **[BUILT 2026-11-08]**
>
> A training is *a tool type, at the full bonus* &mdash; and an uncapped bonus on a tool nobody owns
> changes no number until somebody goes shopping. Six of the trainings a node teaches reach a tool
> the catalogue carries, and whether the reward did anything depended on whether the character had
> happened to buy one. So the node hands it over:
>
> | Node | Teaches | Issues |
> |---|---|---|
> | **Quiet Hands** | lockpicks | Lockpicks |
> | **Ropework** | rope and climbing | Climbing Rope |
> | **Armoury** | armour and its repair | Repair Kit |
> | **Anatomy** | treating wounds | Healer's Kit |
> | **The Cloister** | treating wounds | Healer's Kit |
>
> **Except on a crossing**, and that is this section's own rule rather than an exception to it: a
> crossing is paid in **access, not in grants** (§1), because the cards are behind the title it
> opens. Two nodes that teach a training are crossings &mdash; *The Crush* and *Tripwire* &mdash;
> and they issue nothing. It was tried the other way first and the reward curve went flat between
> levels 9 and 10, because an item is weighted like a card: the back-half invariant found a rule
> this document had already written down somewhere else.
>
> **And it stops at tools.** A service weapon or a suit of armour is the obvious next thought, and
> the answer is no: those are **measured** numbers &mdash; Plate wins 100.0% of the published fights
> &mdash; so issuing one moves the fight the whole game is balanced against, and would want
> measuring before it wanted writing. A tool changes a check nobody has simulated and caps at +2.
> The line is between a number this project has pinned and one it has not.
| **Ritual Magic** | Add 1 to every ritual check you lead | The Recipe Book also grants Mending. Quiet Nights leads to Ritual Ascetism, which raises your token maximum by one. |
| **Ritual skills** | Invoke one relevant tag for advantage | Letters gives Copy Recipe. Demonic Language and Demonic Lore are separate choices after Letters. Find [treasure rituals](rituals-v0.4.md) in play. |
| **Recipe** | Learn one standard ritual permanently | The Ashen Skin, The Hushed Bell, The Silver Sieve and The Last Knot each have their own node after The Recipe Book. Each still requires preparation. |
| **Know-how** | A situation you have **advantage** in | A background gives one; a Way gives more |
| **Mastery** | Each copy adds 1 to a played card of the named approach. **[RULED 2026-12-25]** Expertise is folded into it: a node that once raised one card now grants one more Mastery | Each Mastery adds to checks and saves when a card of that approach is played. Every Way can grant Mastery in each approach it teaches through Expertise. |
| **A language** | One of Firma's nine, read and spoken | **[BUILT 2026-11-02]** Binary like a training: you read Reversed or you do not. Taught where its speakers are studied |
| **Feature** | A feature slate, passive or active | Bounded by bonus groups (§5). **[BUILT 2026-11-01]** — and a granted feature carries text only, never a figure: see below |
| **Obligation** | A feature you **cannot remove**, binding in text, in the action deck or in the fate deck | What you owe for what you were taught — see below |
| **Item** | A slate you keep | For signature gear a Way grants, not ordinary loot |
| **Prune** | Remove one card from your action deck **or your skill deck**, permanently | The only way to drop a dead card (§8). **[BUILT 2026-11-01, WIDENED 2026-11-12, SPLIT 2026-12-11]** — the one reward that asks the player a question, since only they know which card died. It reaches the cards nobody chose and the injuries you are done carrying: see below **[WIDENED 2026-12-13]** It reaches the skill deck too, at the player's choice: 27 nodes add skill cards and until now nothing could take one out (approach-deck 7) |
| **Injury prune** | Lift one permanent injury, for good | **[BUILT 2026-12-11]** The other half of what a prune used to be. Only Way of Oblivion's second line grants it (§6a), and it goes out through the ritual's door, so the cards the injury dealt leave with it. It does not reach an Obligation or a lasting injury |
| **Focus** | Raise your maximum Focus | Each approach card you commit to a check or save costs one Focus. The refill is free. |
| **Stamina** | Raise how many cards you may play in a fight (core-rules §8) | **[RULED 2026-11-12]** Replaced the deck cap when stamina stopped meaning deck. A flat trait, so **not** bonus-grouped — and **one point is the whole of what a node may grant**, for the reason in §5b |
| **Skill hand size** | Hold one more skill card, to the cap of **6** | **[BUILT 2026-12-13]** A better choice among the skill cards you own, not an extra check, so **rung 2**, a step below the action hand. The **Way of Mind** and **Way of Faith** nodes each grant one: the two Ways whose trade is knowing things. A character in both reaches the cap |
| **Hand size** | Raise how many cards you hold, to the cap of **7 cards** | **[BUILT 2026-11-12]** The one reward on this list that **takes something back**: **one card more in hand, one card fewer you may play**. Unpriced it is the dearest reward in the game and had no row here at all. See below |
| **Carry** | Raise your carrying limit, in kilograms | **[FOUND 2026-11-07]** A flat trait like the deck cap, granted by **six** nodes before it had a row here at all — and the second hole the reward audit found, pointing the other way: a reward the graph hands out that this table never offered. See below for what it is worth |
| **Spell slot** | One more point of **formula strength** you may prepare (core-rules §4) | Way of Mind's and Way of Faith's version of a deck cap |
| **Health** | Raise max Health | |
| **Rest token** | One more (§8 promises these come from leveling) | |
| **Luck** | One weak fate card reads as a plain one | **[BUILT 2026-12-05]** The fate deck is twenty cards every character owns identically, and this is the first thing that varies them. *No Worse Than That* makes your **−2** read as **±0** ([core-rules.md](core-rules.md) §6). **Once per character** — see below |

> **A prune takes one card, or one injury &mdash; and that is what retired *Adapted*.**
> **[RULED 2026-11-12]**
>
> > **[SPLIT 2026-12-11] It is two rewards now.** A **prune** takes a card (or a card nobody chose)
> > and an **injury prune** lifts an injury. One list made the rarest reward in the game a choice
> > between shaping a deck and healing a Maiming; Way of Oblivion (§6a) gives each its own line, and
> > the four prunes elsewhere on the graph are card prunes. What follows is the ruling as it stood,
> > and every argument in it still holds of whichever half it is about.
>
> It offered action cards and nothing else, which left out the two things a player would most like
> to drop.
>
> **The cards nobody chose.** A Wound, a Taint, a Doubt, a Rage, a Compulsion. Nobody put one in
> the deck, none of them can be played, and they come round again on the pile's own clock. *For the
> player everything in a deck is a card*, and the one card they would most want gone was the one
> card the dialog would not list.
>
> **And the injuries**, which is the job *Adapted* used to do. That read *name one injury you
> carry; its penalty no longer applies*, and it was the brake fitted before core-rules §8 uncapped
> Maimings. A prune removes the injury instead of muting it, so the brake is still fitted with a
> reward the game already had, and the one levelling option that pointed at **another slate** is
> gone &mdash; it cost a schema field, a predicate and the same question in all five readers of an
> injury's numbers, and four readers out of five would have been a reward that works on a sheet and
> not in a fight.
>
> **The two halves are connected, which is why this is one ruling and not two.** Five injuries deal
> an intruder card: *Night Fears*, *The Eager Hand*, *Compelled Step*, *Hollow Eyes* and *The Debt*.
> A prune that reached any card on the table would have let a player pull an injury's teeth while
> the injury stood &mdash; so a pruned injury goes out through the same door a ritual uses, which
> already takes back exactly the cards that injury dealt.
>
> **Two things it does not reach.** An **Obligation**: *The Debt* says in its own text that no
> ritual lifts it, and the one injury nothing can lift must not become the easiest one in the game
> to walk away from. And a **lasting** injury, which heals itself after so many days of rest —
> spending the rarest reward here on one is a mistake the dialog should not offer to make.
>
> **The deck floor is unchanged and applies to the deck's own cards only** (§8). An intruder does
> not count toward the deck limit on the way in, so it cannot be the thing that stops you dropping
> one on the way out, and an injury was never in the deck at all.

> **Hand size is the only reward here with a price, and the price is what made it printable.**
> **[MEASURED 2026-11-12]**
>
> It is the most expensive stat measured anywhere in this project. A card of it is worth
> **+0.8 / +4.0 / +7.4 / +9.6** across the four published encounters, which is above every member of
> rung 2 and most of rung 3 &mdash; and that is why this table had **no row for it** for as long as
> the table has existed. The validator pinned the absence shut on purpose: *a key with no reward row
> is the correct state for a reward too expensive to print.*
>
> **What changed is §8.** Under *your action deck is your stamina* a big hand carried a hidden
> drawback, because every card held was a card out of a finite draw pile; the curve saturated and
> the sixth card read as selection rather than endurance. Drawing is **free** now, so hand size is
> pure selection with no counterweight, and the curve stopped saturating and started
> *accelerating*: **+9.6**, **+11.9**, **+11.1** for the fifth, sixth and seventh card on the Deadly
> encounter. The reward got dearer the day the rule got simpler.
>
> **So it is sold rather than given.** At **&minus;1 stamina** it measures **+0.3 / +2.1 / +2.6 /
> +4.5**, about one point of Health: below both of its rung-2 neighbours on three encounters and
> level with them on the fourth, which is a row a player can turn down. The two halves simply add,
> so the price does what it says and nothing else. At &minus;2 it goes negative or flat on all four
> and becomes a trap, which is the finding that mattered most &mdash; the intuitive price was the
> wrong one.
>
> **And the price is paid in tempo.** Reactions do not move (4.60 to 4.62 a fight); breaths do (1.53
> to 1.81). A card of hand size costs you about a third of a turn standing still, which is why the
> row sits on the **Executioner** run, whose axis is Tempo.
>
> **The cap is 7, and three arguments arrive at it.** It is where the *priced* curve flattens
> (+0.1 / +0.0 / &minus;2.0 / +3.3 from 7 to 8). It is what the content already builds to, because
> base 5 plus *Quick* plus the *Crown of the Quiet Mind* is 7 and both are already paid for, so a
> cap of 6 would have cancelled a trait or a 1400-value wonder. And the tray's hand wraps, so the
> legibility half of the original argument does not need 6 either. A grant the cap eats is shown on
> the sheet rather than swallowed, because a reward that reads correctly and changes no number is
> this project's signature defect.
>
> **[RULED 2026-12-12] Quick pays the node's price; the Crown stays free.** *Quick* is now *hand
> size +1, max Stamina &minus;1*, the same trade as the node, because a background feature is one
> of several a character might have picked and should not undercut a level. The *Crown of the Quiet
> Mind* keeps its card for nothing: it is paid for in 1400 gold and a head slot, and a wonder is
> supposed to be better than a level. The cap of 7 is untouched. The question as it was put:
>
> **Two things grant hand size for nothing, and this row charges for it.** *Quick* is a
> trait and the *Crown of the Quiet Mind* is a 1400-gold wonder, and both hand over a card with no
> price at all &mdash; while a whole node pays a point of stamina for the same card. The cap stands
> on their existence, so they cannot simply be cut; the question is whether either should pay what
> this row pays. [equipment.md](equipment.md)'s own rule cuts one way (stamina is *a dangerous
> thing to hand out on an item*) and *a wonder is supposed to be better than a level* cuts the
> other.

> **[FOUND 2026-11-07, FIXED 2026-11-07] This table was read in one direction for the first time,
> and it had a hole at each end.**
>
> Every check on the rewards started from the **graph**: here are the keys the nodes use, does each
> have a price, does each have a rung. Nothing started from **this table** and asked which of its
> rows no node has ever granted — and nothing at all asked the reverse, which of the graph's grants
> this table never offered. Both questions had answers.
>
> | Direction | What was missing |
> |---|---|
> | **the rules offer it, nothing grants it** | **Deck cap.** On this list, named in §1 among the generic pool, carried by the accumulator since the data model was written, and granted by **no node in the game**. One *wonder* granted it and that was all |
> | **the graph grants it, the rules never offered it** | **Carry.** Six nodes grant it, it has had a rung in §5b since that section was written, and this table had **no row for it** until today |
>
> Both are fixed: *The March* on the Way of Strength trunk grants the deck cap, and Carry has a row.
> Both directions are now pinned, so neither end can open again quietly.
>
> > **[2026-11-12] And the pins earned their keep, on the same row.** When stamina became a stat of
> > its own, *your action deck is your stamina* stopped being true and a bigger deck became a
> > **drawback** — so the deck cap was a reward that took something away, in both places that
> > granted it. The two checks above fired on the next run: one reporting a reward the rules offered
> > that nothing granted, the other a grant the rules never offered. The row is now **Stamina**, the
> > March grants a point of it instead, and *Deep Pockets* grants carry.
>
> **The deck cap went to Strength because it was measured, not because the slot was empty.** Way of
> Shade's trunk *prunes* and Way of Strength's trunk now *caps*: Shade refines its deck, Strength
> adds to it, which is the one axis the two Ways were supposed to be opposites on and only one of
> them had a lever ([specializations.md](specializations.md) §5a.1 puts four titles on **Deck shape**
> per Way, and two of Strength's — Ironclad and Berserker — had nothing on their route that touched
> a deck at all). Against the published encounters, 3000 fights:
>
> | | 3 spears | 4 spears | 5 spears | 2 spear 2 bow | mean |
> |---|---|---|---|---|---|
> | 16 cards | 99.0 | 90.8 | 67.6 | **40.5** | 74.5 |
> | 20 cards, filled with the best card | 99.6 | 94.6 | 79.5 | **37.2** | 77.7 |
> | 20 cards, filled with a dead card | 98.9 | 89.7 | 68.6 | 41.3 | 74.6 |
> | 22 cards, filled with a dead card | 97.4 | 87.9 | 66.7 | 38.9 | **72.7** |
>
> **A cap is permission, not power** — which is exactly what §8's grow/prune tension says it should
> be. Filled well it is worth **+1.5 at eighteen cards, +3.3 at twenty, +4.3 at twenty-two**; filled
> badly it is worth nothing, and at twenty-two cards it is worth **−1.8**. And look at the archer
> column: **against two spears and two bows the cap loses money even filled well**, 40.5 down to
> 37.2, for the reason core-rules §11 already published — *mobility is the most valuable thing in a
> starter deck* — because a bigger deck draws your one Move card less often. So the cap is worth
> most to the Way that stands and fights and less than nothing to the Way that has to close a gap,
> which is the strongest argument available for where it went.
>
> **Carry, measured the same way, is worth nothing in a fight at all**, and that is not a complaint
> about the reward. The limit is **40 kg** and the heaviest loadout in the catalogue — Plate, a
> longsword and a shield — is **25**, so no amount of armour makes the limit bite. What makes it
> bite is loot, and core-rules §4 prices going over at **68 to 82 points of win rate**, the most
> expensive state in the game. So carry is all-or-nothing by design: worth zero until the party
> picks something up, and worth more than any other rung-1 reward the moment it does. Rung 1 is
> right because the *reward* is narrow, not because the effect is small.

> **[BUILT 2026-11-02] A language is taught where its speakers are studied.** The world's
> *Languages* list (worldinfo/Firma.md) is the brief and the content is a transcription of it,
> checked against it in both directions. **Seven of the nine are on the graph**, and not one of them
> was placed by taste: each sits on a node whose own reward already names those speakers.
>
> | Language | Taught by | Because |
> |---|---|---|
> | **Imperial** | *Letters* (Mind trunk), *Spy* (Shade), *Politician* (Shade) | The diplomatic lingua franca, so it belongs where reading does — and a spy speaks what a scholar reads, which is why more than one node teaches one tongue. **[2026-11-07]** The Politician is the third, and it arrived by subtraction: that node granted a training in `oratory` that no tool could ever uncap, and a diplomat's tongue is the rung-1 reward it should have had |
> | **Elvish** | *Debts* (Spiritualism) | The elves' and *most of the lesser gods'*, and that node already knows who owes whom among them |
> | **Troll** | *Nine Names* (Spiritualism) | The Troll King is a minor god and *essentially all trolls follow him* |
> | **Demonic** | **Demonic Language** after Letters or **Blood Magic** | Blood is the currency it is spoken in: the demons let the necromancers use the Third Side *in exchange for human sacrifices* |
> | **Reversed** | **Necromancy** | *Reversed elvish used by undead* — the only school with anybody to practise it on |
> | **Valgar** | **Divination** | A *lost* language is not learned from a speaker. It is read |
> | **Burrowing** | *Driven Out* (Vulpet) | Vulpet was driven out and rules the land beneath, and the mole men down there follow the Queen of the Dark |
>
> A language granted twice is one language: `learned` dedupes, the way it does for a training.
>
> **[BUILT, noted 2026-12-13]** Both are taught now, by the **origin** you grew up in: *Wolf Peak*
> grants Perga and *Saag et Haar* grants Veche, which is the shape this note asked for. The note as
> it stood:
>
> **Perga and Veche are taught by nothing, and that is the finding rather than the gap.**
> They are regional human tongues — the language at wolf's peak, the local tongue in Saag et Haar
> — and nobody *studies* those. You grow up in them, which makes them a **background**'s to give.
> A background has no mechanical representation yet ([backgrounds.md](backgrounds.md) is a template
> with nothing behind it), so the field they will land in exists on the character and the grant does
> not. Whatever gives backgrounds their skill cards and training should give these.

> **Luck is a rung-3 reward measured at rung-2 money, and the row stands anyway.**
> **[RULED 2026-12-05]**
>
> A swapped −2 is worth **+0.3 / +2.8 / +4.5 / +3.1** win rate on the four published encounters
> ([../sim/analysis-2026-12-05.md](../sim/analysis-2026-12-05.md)), which is a point of stamina
> almost row for row — and §5b weights a **feature** at 3. The temptation is to give it a rung of
> its own, and §5b's own answer to that question is no, in the words it used for stamina: *this
> table sorts rewards by **kind**, and the measurement belongs to the question of how much to hand
> out, which is a different question.* Luck is a feature slate. It is rung 3 as a kind.
>
> **So the price is scarcity, which is the lever §5b says is the sharper one.** **One swap per
> character, ever.** The deck's other weak card is the **Miss**, worth nearly twice as much
> (+0.8 / +5.1 / +8.7 / +3.7) — and a third of that is its reshuffle, so swapping it moves
> core-rules §6's `2/k` readout as well as the number. Nothing hands the Miss over today and
> nothing should until that sentence has its qualifier.
>
> **Two swaps are not worth two swaps**, which is the other reason the rule is one. Measured
> together the −2 and the Miss pay **+1.1 / +6.3 / +12.7 / +5.7** against **+1.1 / +7.9 / +13.2 /
> +6.8** apart: a ladder of them hands over less at each rung while this section asks a deeper node
> to pay more.

A node may grant **several of these at once** — "a card *and* a prune" is one node's reward. That is
how a branch keeps a deck from drifting upward every level without spending a whole level on pruning.

> **[BUILT 2026-11-01] Way of Shade's prune sits on the trunk, not on the Cutpurse run.** *Footwork*
> grants a card and a prune, so every Shade character gets one chance to drop a dead starter card.
> Putting it on the Cutpurse branch would have been the obvious place and the wrong one: Cutpurse
> **paid in deck size**, and handing its own run a prune refunds the price the node is built on.
> Where a prune sits is a balance decision, not a convenience. *(Cutpurse pays in a slot kept free
> since 2026-12-27; the prune stays on the trunk, where every Shade character gets it.)*

**Gold is not a reward.** A level is a permanent change to who you are; coin is something you find
and then spend, so a level spent on it is a level you can lose. Money comes from play — loot, work,
downtime (skill rules §6) — and a node that handed it out would be giving the one reward the
character could wake up without.

**Cards are the backbone, features are the spice.** A feature never dilutes anything, so a
feature-heavy branch makes characters monotonically stronger. A card costs you something to gain,
since more cards means your best ones come up less often — which is the tension §8 already rests on,
and it only exists if cards are what you mostly gain. Simulation is blunt about it: a 12-card deck
pruned *well* matches a full 16, and pruned *badly* collapses to 45%.

### Obligations

Some things are not taught for free. The elves want something back, a minor god wants a pact kept, a
priest owes vows and a pilgrimage. **An obligation is a feature the character cannot remove** — the
GM writes it, the GM holds it, and no prune, rest or level takes it off the sheet.

A feature slate is already permanent and already sits in front of the player where they cannot forget
it. What is new is only that this one is **not theirs to drop**, and that its text is a debt rather
than a benefit.

An obligation can bind in three ways, and a single one may use more than one:

| | How it binds | Examples |
|---|---|---|
| **In text** | The table enforces it. No mechanism, just a sentence everyone can read. | *You may not wear armour. You may not own gold. You must attack anyone who taunts you.* |
| **In a deck you play from** | Cards you did not choose, in the **action** deck or the **skill** deck. A compulsion must be played when it comes up; a bound **Taint** card simply is the hole it left. | a compulsion that fires whether or not this was the turn for it; the necromancer's forgetting |
| **In the fate deck** | Cards you did not choose, permanently in the deck you draw luck from. | the Shadow mage's **Wild** card, one per formula |

The three are a ladder from trust to enforcement, and **the right rung is the loosest one that
holds**. A sentence costs nothing to write and nothing to run, and most obligations should stay
there; put it in a deck when the table keeps forgetting, or when the point is that the character
*cannot* remember.

**Deck obligations need not be bad.** A card that must be played can be a strong card — it is still
an obligation, because it takes the choice of *when* away from you. A god who makes you brave is
every bit as binding as one who makes you poor.

Both deck forms have precedent. Wounds and Taint are already cards you did not choose sitting in a
deck you did (core-rules §8), and Blessed and Cursed already shuffle cards into the fate deck
(§6) — the difference is only that an obligation's are **permanent**.

**Bound Taint.** A Taint card an obligation put there is *bound*: a cure and Cleansing do not lift
it. An obligation may name the one thing that does, and the price should be the thing that was bought
with it — the necromancer gives the formula back and the hole closes
([specializations.md](specializations.md)). Bound Taint still counts toward **Signs of Corruption** at 3, which
is what keeps a school paying this way from being cheap: the third purchase is where it shows on the
body.

> **[RULED 2026-12-12] A prohibition is warned of, never blocked.** Where the engine can see the
> act, it lets it happen and the chat names the Obedience broken; the GM rules what it costs. The
> ones it can see are the Eternal Spirit's armour and burden (announced once, when the breach
> begins), Vulpet's refusal of help (announced when an ally Heals, takes a hit for them or
> Shakes) and Fagar's trick that works once (announced when a second copy of a miracle is cast in
> one fight). The rest, *you may not give ground* among them, stay text obligations on their slate.
>
> **[RULED 2026-12-26] A price is paid, not warned of.** An obedience that is a cost rather than a
> ban is charged by the engine: the Eternal God's deck is pruned to twelve as the vow is sworn and
> after every new action card, Sessyfyn's Miss and Critical and the Flagellant's Wild go into the
> fate deck for good as the vow is sworn, The Purple's first miracle of each fight deals its Body
> Taint, the Anchorite's cloister sets approach cards aside at every long rest, and every miracle
> costs a priest of Valtor one more Burn than it prints and a priest of Vax at least 1 Health
> (ruled 2026-12-27; the price names the vow). Blocking was rejected because a refused
> equip or a refused heal takes the decision away from the table, and an ally's card would already
> be spent. (`module/obediences.mjs`.) The question as it was put: how a prohibition is actually
> blocked — "you may not wear armour" needs the HUD or the rules to stop it, or it is a text
> obligation after all.
>
> **[RULED 2026-12-27] Every Obedience, every gift and the Tactic is a feature slate.** What changes
> a card should be something the player can read, so each vow sworn puts its Obedience on the sheet
> as a feature slate, a lone god's gift beside it, and each title's Tactic as one more. The
> node keeps them: renounce the vow and its slates go, take another title and its Tactic joins
> the others **[RULED 2026-12-31]**. The engine reads the slate and never the node, and the chat names the slate when it
> acts: *Solidarity* keeps a miracle prepared, *The Purple's Obedience* deals the Taint. An ally's
> Bodyguard or Mend that would fire by itself passes over a character holding *Vulpet's
> Obedience*; a card an ally chooses to play on them still lands, and the breach is announced.

> This is the price four of the Way of Mind schools already charge in the world document — Glamour,
> Spiritualism, Household magic and all of Priest magic
> ([specializations.md](specializations.md)). It is one answer serving four nodes.

### The skill side

Three of those rewards are skills, and they are the three things a background already gives
([backgrounds.md](backgrounds.md)): a **skill card**, a **training**, a **know-how**. A background
is who you were before the Way; the graph keeps giving you the same kinds of thing afterwards, which
is why the two halves of a character never need separate machinery.

> **Skills belong on minor nodes.** A major node is a title and a fighting identity; a skill is a
> thing you picked up along the way to one. Putting skills on the ordinary nodes between the titles
> is what gives those nodes something to be — otherwise a trunk is three levels of filler waiting for
> a specialization, which is the failure mode §5a warns about from the other direction.

[skill-rules.md](archive/skill-rules.md) §8's *Add or Upgrade, and prune 1* therefore describes **what a
skill-card reward looks like** rather than a separate per-level entitlement. Training in downtime is
unchanged and still the way to redirect between levels.

## 5. Specializations

Some nodes confer a **title**. A Way of Shade character who takes the Thief node is a *Thief* — the
sheet, the token and the character's own idea of themselves say Thief, not Shade.

Specializations chain, because they are just nodes further along:

```
Way of Shade → Thief → Assassin → …
```

Each is reached by walking the nodes between, so a title is **earned through the levels that lead to
it**, not picked off a list at creation. **[RULED 2026-12-31]** A specialization node is a node
like any other: you hold **every** title you have earned, and the sheet names them in the order
you took them.

## 5a. Writing a major node

A **major node** is a specialization — a node that gives you a title and a fighting identity.
Ordinary nodes are small and may be anything; major nodes are what a character *is*, so they are
written to a fixed shape, the way [backgrounds.md](backgrounds.md) writes backgrounds to five parts.
Same reason: they become simple to write and easy to compare.

**[RULED 2026-12-29] A Way root's title is a name.** Warrior, Shade, Scholar and Sworn are titles,
but walking into a Way is not yet a specialization: a root has no Signature and no Tactic, and is not
written to the eight parts below. What it gives is its own grants, an approach card and, on the two
casting Ways, spell slots and the slot limit every casting title raises. The Way's axis and resource
describe what its cards and specializations do, and the pane and the creation guide say so rather
than print them as something the first step gives.

### The stringency problem

The root keeps every Way reachable and most branches wait for you indefinitely, so a Thief may take
the Duellist branch at level 8 and Way of Mind at level 12. **In a graph you can eventually walk all
of, choosing a branch costs nothing by itself.** Opportunity cost alone will not differentiate
builds. Four things do:

| Device | How |
|---|---|
| **The choice is exclusive** | The node's group closes every rival node for good (§3). The strongest device, and the only one that makes the frontier shrink — spend it on the handful of choices that should define a character, not on every branch. |
| **Depth takes commitment** | A branch's later nodes require **several** of that branch's own nodes, not just one (§10). A dabbler reaches the first node of anything; only an investment reaches Assassin. |
| **The node costs you something** | Expressed in rules that already exist — a prune, Burn, an **obligation** (§4), a slot you must keep free, cards that dilute a deck. Never a penalty bolted on. |
| **Slot and resource pressure** | A build that needs a free hand cannot carry a shield (core-rules §4). That exclusion is live, and it is the model for the rest. |

### The eight parts

| Part | What it says |
|---|---|
| **Title** | what you are called from here on |
| **Stance** | one sentence: how this build wins |
| **Leans on** | the **one** axis it pushes, from the list below |
| **Pays in** | the resource it spends, and what it is therefore bad at |
| **Signature** | the single card or feature the build is named for |
| **Tactic** | a standing feature that makes a different **position** correct ([way-cards.md](way-cards.md) §2.5) — always on, never a number, and kept with the title like any other feature |
| **Not** | what it is *not* about — a major node is a fighting identity, so skills belong on the minor nodes around it, never here |
| **Opens** | which nodes it puts on the frontier |

**Signature and Tactic are the pair, and they divide cleanly**: the Signature is what the node lets
you **do**, the tactic is how it makes you **stand**. A Signature is a card and is therefore in hand
about a third of the time; a tactic is a feature and is therefore true on the turn you are deciding
where to go, which is the only turn it would matter on.

> The heading said *six* and the table had **seven** rows before the tactic was added. Counting one's
> own list is apparently the hardest part of writing one.

The **axes** are not new mechanics; they are the levers the engine already has:

| Axis | Lever |
|---|---|
| **Tempo** | Spent, Burn, Ready costs, what a turn sets up |
| **Position** | Move, range, Blast against Aimed, cover |
| **Reactions** | what you do on other people's turns, paid for in cards |
| **Control** | conditions you put on other people |
| **Deck shape** | a floor of 12 and no ceiling, pruning, Way of Oblivion |
| **Preparation** | anything decided before it matters — spell slots, a set trap, a loaded gun, a weapon slung on the back |
| **Support** | what you spend your turn on when the payoff lands on somebody else's |

### 5a.1 The cell: axis and resource as a pair

> **The writing rule:** two major nodes reachable from the same place must **lean on different axes
> and pay in different resources.**

An axis on its own will not do it. There are seven axes and — on the current list — thirty-five
fighting nodes, so collisions are guaranteed by arithmetic before anyone writes a word; the axis
column tells a player which lever a build pulls, never what the build is. See the audit in
[specializations.md](specializations.md), which found **two pairs of nodes that were the same build
written twice**, and both times the axes matched.

So the rule compares a **pair**, and the second half comes from a closed list too:

| Resource | What paying it looks like |
|---|---|
| **Spent** | cards burned for the rest of the fight |
| **Burn** | cards out of your hand this round |
| **Halves** | secondaries that go on Move or Ready instead of on damage |
| **A slot kept free** | a hand you may not fill, or a worn slot you must leave empty |
| **Weight** | carry allowance, and Overloaded |
| **Health** | paid to learn, or paid to cast |
| **Taint** | cards in a deck that cannot be pruned (section 4) |
| **Deck size** | cards that dilute, or a deck you must keep small |
| **The fate deck** | cards you did not choose in the deck you draw luck from |
| **Spell slots** | a short list, or one formula that eats the list |
| **A turn spent early** | setup that pays off later, or not at all |
| **Someone else's turn** | you act when they act, and only then |
| **Range** | you work in one band and are poor in the others |
| **An ally** | the build is ordinary without one beside you |
| **Ground** | open space, a line, high ground — or standing still to get it |
| **A weapon's value** | the Strike number on the item, given up altogether |
| **Gear you can lose** | a mount, a cannon, a shield: ordinary without it, and the GM can take it |
| **An obligation** | a feature you cannot remove (section 4) |

A node's **cell** is the pair. Eighteen resources across seven axes is 126 cells, which is room enough
that distinctness is a writing habit rather than a puzzle.

> **The last three were added late, and that is a lesson.** This list was written out of Way of Mind
> and Way of Shade, whose costs are all abstract — slots, cards, luck, knowledge. It had no entry for
> a mount, for open ground, or for giving up your weapon, so **Way of Strength's prices had to be
> written as prose**, and prose cannot be sorted or checked. The Way read flat partly because our
> vocabulary for it was thinner than the Way is. If a Way's costs keep coming out as sentences, the
> list is short, not the Way.

- **Hard rule:** no two nodes sharing a predecessor may occupy the same cell. The graph validator
  refuses it (section 8), alongside the acyclicity and prerequisite checks.
- **Warning:** a repeated cell anywhere in one Way, or the same cell in two different Ways. Legal,
  and usually wrong.
- **A child may deepen its parent.** The rule governs siblings only, so a node that follows its
  parent on the same axis, or pays in the same resource, is doing what a branch is **for**. Way of
  Shade's Bard follows the Duellist on Reactions and is the Duellist's reactions pointed at somebody
  else ([specializations.md](specializations.md)); if that were forbidden, every branch would have to
  change the subject at every step.

### 5a.2 The swap test

The cell separates builds on paper. The **Signature** is what separates them at the table, and it has
one test:

> **Offer the Signature to a sibling node. If it would work there, and that sibling would want it, it
> is not a signature — it is a reward that happens to be sitting on this node.**

A Thief would happily take *advantage against anyone Slowed, Prone or unaware*, and so would an
Assassin, a Duellist and a Burglar. That card fails the test. *Advantage against anyone **you** put a
condition on this fight* does not — it is worthless to a build that applies no conditions, which is
exactly what makes it the Thief's.

The test is strict on purpose: it is passed only by a Signature that is **bad on the other nodes**,
and a build is memorable in the degree that its best card is useless to its neighbours.

### 5a.3 One thing you give up, in rules

> **Every major node subtracts something.** Not flavour — a clause the engine enforces.

Additions stack and blur: three nodes that each add damage are one node with three names, and a
character who takes all three is simply stronger. Subtractions do not stack, cannot be accumulated,
and are impossible to confuse with one another.

This is the cheapest device to write and the one with the most effect, and the evidence is already on
the list. The two most vivid nodes anyone has drafted are **Berserker** (*cannot defend*) and
**Street Fighter** (*no weapon value at all, both hands always free*). Neither has a Signature
written yet, and both are already unmistakable.

The subtraction and the **Pays in** resource are usually one sentence seen from two sides. Where they
are not, the node is probably paying in something it does not care about.

### 5a.4 Signature shapes

A Way whose ten nodes all grant *+2 to something* has ten nodes and one idea. These are the kinds of
thing the engine can actually be bent into, and **a Way may use each shape at most twice**:

| | Shape |
|---|---|
| 1 | **An odd pair of verbs on one card** — *Move, then Strike*; *Defend, then Ready* |
| 2 | **A card playable on someone else's turn** |
| 3 | **A cost conversion** — pay Burn where everyone pays Spent, or Health where others pay cards |
| 4 | **A cost waiver** — one thing stops costing you a Ready, a hand, a slot |
| 5 | **A condition in your hands only** — one nobody else applies, or one that does more when you apply it |
| 6 | **A change to a fate deck** — yours, or the enemy's |
| 7 | **A slot rule** — a third hot slot; a worn slot that behaves like a hot one |
| 8 | **A deck or hand rule** — draw one more, see the top card, Catch Breath differently |
| 9 | **An extended group** — one more from a bonus group, in one action (core-rules §5). **[RULED 2026-12-27]** It was *a bonus group only you may stack in*, the exception to *highest wins* that Blocks adding retired |
| 10 | **A turn-structure change** — act out of order, two secondaries, a half you take back |

The budget is the point. Shapes 2 and 10 are the strongest and the most expensive to balance; shapes
1 and 4 are nearly free and carry a surprising amount of identity. Nothing here is a new mechanic -
each shape is a lever the rules already pull somewhere, which is the same standard the cost row above
holds a node's price to.

### Examples

Worked examples of the eight parts, written before the Ways were built. **[UPDATED 2026-12-31]** The
built nodes are in the game's content (`module/content/nodes.mjs`); where an example and a built node
differ, the node is the rule.

#### Way of Shade

| | |
|---|---|
| **Stance** | You win by not being where the blow lands, and by hitting what cannot hit back. |
| **Leans on** | Position |
| **Pays in** | **Halves.** Your cards spend their secondary on Move far more often than Strength's do, so you deal less per turn and choose where every turn ends. |
| **Signature** | A card whose primary is *Move, then Strike* — reach is the attack. |
| **Opens** | Thief, Scout, Duellist |

#### Thief

| | |
|---|---|
| **Stance** | You take the opening, and then you take everything else. |
| **Leans on** | Control |
| **Pays in** | **A free hand and a light weapon.** No shield, no two-hander: both of your hands are working. |
| **Signature** | A feature that turns a condition you applied into an opening — advantage against anyone Slowed, Prone or unaware. |
| **Opens** | Assassin, Burglar, Cutpurse |

#### Necromancer

| | |
|---|---|
| **Stance** | You spend your own substance, and what you spend it on does not tire. |
| **Leans on** | Preparation |
| **Pays in** | **Taint**, into your own skill deck — one bound card per formula *learned*, not per slot prepared. The deck you think with fills up with holes, and at 3 you show Signs of Corruption (core-rules §8). Bound means no cure lifts it; surrendering the formula does. |
| **Signature** | A prepared spell that is worth the Taint it costs. |
| **Gives up** | **Breadth.** Every other school hoards a book and chooses on the morning; a necromancer's library stays as short as their Health allows. |
| **Opens** | *(the school's deeper nodes)* |

#### Divinator

| | |
|---|---|
| **Stance** | You do not win the fight. You decide who does, and when. |
| **Leans on** | Support |
| **Pays in** | **Someone else's turn.** What you arrange is cashed by another character, and only if they act before a Miss or a Critical reshuffles the deck. |
| **Signature** | *The Reading* — **Read 3** (core-rules §6) on any **one** fate deck: a companion's, or an enemy type's. |
| **Gives up** | **Your own fate.** No divination of yours may look at or reorder your own fate deck. The seer is blind to themselves. |
| **Opens** | *(the school's deeper nodes: avert, and hold a draw)* |

Divinator is the example of **5a.3**, because the one clause it gives up is doing four jobs at once.
It is the whole flavour; it forces the node onto Support, since a power that cannot help you is only
worth anything aimed at someone else; it is the balance, because a diviner stacking their own deck
would be a damage school with a tell; and it is what makes the Signature **fail the swap test for
every sibling** — offer *The Reading* to a Blood mage or a Necromancer and they decline, because the
only deck it may never touch is theirs.

Note also what the Signature costs the rules: **one keyword**. Fate decks, the per-type enemy decks
and the reshuffle-on-Miss-or-Critical are all core-rules §6, written for other reasons, and the
reshuffle is what stops a diviner banking two good draws. *Read N* is named there now, beside
*Foresee*, so any card or feature can use it. [specializations.md](specializations.md) works it
through.

Necromancer is the example worth studying, because its cost is **not invented for it**. Taint already
exists, already distinguishes body from mind, already has a face in the icon set and a Signs of Corruption
threshold in the rules. A major node is written well when its price is a rule the game already had and
nobody had spent yet.

It is also where 5a.3 earns itself. The world document prices necromancy in *forgetting*, and the
first reading of that was a forced **prune** — a deletion, which is invisible at the table, pushes
Deck shape instead of Preparation, and spends the same verb as one of section 4's rewards. A bound
Taint card is the same fiction read as **dilution**, and it is felt every few draws for the rest of
the character's life. [specializations.md](specializations.md) argues it out in full.

## 5b. The reward climbs with the branch  **[BUILT 2026-11-07]**

> **A level late in a branch must not buy less than a level early in it.**

§5a makes a branch *cost* more as it deepens — *depth takes commitment* — and said nothing about what
the deeper node hands back. Measured, the graph was doing the opposite at both ends of the longest
runs, and the cause was structural rather than careless: titles and their Signatures land in the
middle of the graph, so whatever trails behind a title was written as filler.

### How it is measured

Level is the **cheapest legal route** (§7.1), and the reward is scored on §4's own ranking of its
list rather than on a new one:

| Weight | Rewards | Why that rung |
|---|---|---|
| **3** | action card, formula or miracle, a §4a choice, feature, item, recipe, **Signature**, **hand size** | §4: *cards are the backbone, features are the spice* |
| **2** | Health, spell slot, prune, **stamina** | a permanent number that is always on |
| **1** | training, know-how, mastery, a language, carry, rest token | narrow, binary, or conditional on fiction |

> **Stamina sits on rung 2 because it is a permanent number that is always on, which is what this
> table's rung 2 means.**  **[MEASURED 2026-11-12]**
>
> One point is worth **+0.7 / +2.4 / +5.0 / +4.3** across the four published encounters, against a
> point of Health at **+0.25 / +1.17 / +2.63 / +3.17** — about **twice** a point of Health, which
> shares the rung with it.
>
> **That is a fact about the stat and not about the row.** This table sorts rewards by **kind**, and
> the last column says so: *cards are the backbone* is rung 3, *a permanent number that is always
> on* is rung 2, *narrow, binary, or conditional on fiction* is rung 1. Health and stamina are
> different stats that move different things, and they are the same **kind** of reward — so they
> share a rung, and the measurement above belongs to the question of **how much to hand out**, which
> is a different question and has its own answer below.
>
> **The scarcity is the price, and it is the only one available.** A node grants **one** point, never
> two, and the stat is the only one in the game that does not flatten as it rises
> ([../sim/analysis-2026-11-12.md](../sim/analysis-2026-11-12.md) §1) — so there is no upper end
> where a second point would be safe. That is also why no **item** grants it: 2026-11-01 calls
> stamina *a dangerous thing to hand out on an item*, and *Deep Pockets* — the one wonder that
> granted the deck cap — now grants carry instead.
>
> > **[RULED 2026-11-12] No rung 4, and the question was built on a confusion this note used to
> > contain.**
> >
> > It used to end *"two points of stamina is a rung-3 reward wearing a rung-2 row"*, which swapped
> > the table's unit from kind to win rate in one sentence and made a fourth rung look necessary.
> > Three reasons it is not.
> >
> > **The unit.** Rungs are an ordinal of kinds. Setting them from win rate would mean re-deriving
> > every other row in win rate — what is a prune worth, what is an expertise worth, what is *a
> > language* worth to a character who never meets its speakers — and the last column would become
> > false the moment the first one moved.
> >
> > **The check it serves.** This weight exists for one thing: §5b's invariant that the back half of
> > a branch does not taper, measured as the **mean** reward at each level. A fourth rung for one key
> > inflates whichever levels happen to contain that key and leaves the rest, so the taper signal
> > gets noisier rather than sharper. A coarse ordinal is what a taper detector wants.
> >
> > **The lever already exists and it is sharper.** *One point per node, never two, and no item* is a
> > content rule with a check behind it, and it constrains the thing that actually matters — how much
> > arrives — instead of relabelling it. A weight describes a reward; scarcity limits one.

> **Hand size sits on rung 3 gross, and a price subtracts its own rung.**  **[BUILT 2026-11-12]**
>
> A card of hand size measures **+0.8 / +4.0 / +7.4 / +9.6**, which is rung-3 money by §4's own
> ranking and the reason the reward waited this long for a row. *Fury* is the only node that grants
> it and it pays a point of **stamina** back, so the weight the curve sees is **3 &minus; 2 = 1**:
> the first node in the game whose grants do not all add.
>
> **One is half a rung low, and the lowness is honest rather than a bug.** The rungs are integers,
> the reward is a 3 and the price is a 2, so a priced reward lands between them wherever it is
> really worth. The measurement is the authority (**+0.3 / +2.1 / +2.6 / +4.5**, about a point of
> Health, which is what the node granted before) and the weight is the graph's coarse view of it.
> A scorer that read the keys and ignored the values would have called this node a **5**.

Two things are scored apart from their grants, because their reward is not a grant:

- **A title** is excluded from the curve. Titles are placed by §5a's stringency devices and by §7.1's
  tiers, which is why they cluster at levels 5 and 8 — that is the tier rule working, not a reward
  curve to flatten.
- **A crossing is paid in access.** §1 prices it that way — *a cross edge to a title is cheap, past
  one is the leak* — and the crossings grant no card on purpose, because **the cards are behind the
  title**. A node whose only purpose is to put a title on the frontier is credited with that, or the
  measurement punishes the design for working.

### What the measurement found

> **[FOUND 2026-11-07, FIXED 2026-11-07] Every god's 4 and its 5 were written and on no node at
> all**, and that one gap was most of the problem.
>
> §3.4 of [way-cards.md](way-cards.md) already gives the reason they belong at the bottom of a
> branch — *the 5 is what makes the branch worth walking to the end* — and §1.4 gives the reason
> they **can only** sit there: **strength is the slot cost**, so a 5 is a miracle no caster can cast
> until they hold five slots. The two arguments point at the same node and nobody had put them
> together, so the ladder tops sat in the lists, reachable only by spending a §4a menu pick on them.
>
> Meanwhile the **four deepest nodes in the game** — *Alms*, *Distance*, *The Sixth*, *Echterhof*,
> all at level 11, all the last node of a creed — granted a know-how each and nothing else, and the
> eight minor gods' branches all ended the same way. **Nine of the graph's leaves granted nothing a
> fight would notice.** The longest-invested characters were getting the least.

The rule that came out of it: **a god's 5 goes on its branch's last node, and its 4 on the
second-last where the branch is long enough to have one.** Eleven 5s and four 4s were placed.
Nothing already on those nodes moved — *Driven Out* still teaches Burrowing, *Battle Joy* still grants its
Health — because the point was never to replace the flavour, only to stop it being the whole reward.

Two miracles per god stay off the graph on purpose, so the god's §4a menu node still has something
to offer. **Vax takes its 5 only**, because granting both would make it the second source a
character can be handed entire, and *The First is the one* is an invariant with a reason behind it.

> **[BUILT 2026-11-07] The First is the exception, and its own Obedience is why.** Its slots are
> capped at 3, so its ladder stops at 3 (§3.5 of [way-cards.md](way-cards.md)) and there is no 4 and
> no 5 to place. *Echterhof* pays in a **second prune** instead. That is not a consolation prize:
> The First's axis **is** deck shape, and a prune is the deepest version of what the whole branch is
> about — as well as the one reward §4 calls *the one that asks the player a question*.

### Where it stands

| | Before | After |
|---|---|---|
| Leaves granting nothing a fight would notice | **9** | **0** |
| Mean reward, levels 8 / 9 / 10 / 11 | 2.50 / 2.33 / 1.44 / **1.25** | 2.50 / 2.89 / 3.22 / **4.00** |
| Mean level of a granted **4** | — *(on no node)* | **8.50** |
| Mean level of a granted **5** | — *(on no node)* | **8.09** |
| Mean level of a granted 1, 2 or 3 | 6.14 | 6.14 |

The back half of the graph now **rises monotonically** — 2.50, 2.89, 3.22, 4.00 — and the strength
of what a caster is handed climbs with it, which it could not do before because the top two rungs of
every litany were unreachable by name.

**The load stays varied, and that is deliberate.** The spread at every level is two or three
different weights wide; a level-8 node still grants a single point of carry, and a crossing still
pays a level for a training. What was removed is not the low rewards, it is the low rewards being
*the end of the road*.

> **[CLOSED 2026-12-13] It is a bump at level 7, not a dip at 8 and 9.** Recomputed with the
> validator's own weights, the mean reward by level is **6: 2.95, 7: 4.47, 8: 2.50, 9: 2.90,
> 10: 3.20, 11: 4.00**. Levels 8 and 9 sit where level 6 does. What lifted the middle average is
> level 7's 43 career lead-in nodes, which bundle a know-how with a feature (weights 5 to 10), and
> that bundling is what a lead-in is for. The invariant above, that the back half never tapers,
> holds at every step from 8 to 11, so nothing moves. The note as it stood:
>
> **[OPEN] The trunk is still the richest part of the graph, and the sag is at levels 8 and 9.**
> The four Way trunks average 4.50 against 3.44 across the middle and 2.82 at levels 8–9, so the
> curve is a rich on-ramp, a mild sag, then a rise — not a clean climb. The trunk is rich on purpose
> (§1.4 of [way-cards.md](way-cards.md) put a slot on every trunk node so that every caster reaches
> five), and the sag is where the long creed branches keep their generic rewards. Fixing it properly
> means moving **cards** later, and cards are placed by Way pool rather than by depth (§3.2, §3.3 of
> [way-cards.md](way-cards.md)), so it is a content pass of its own and not a number to nudge.

## 6. A second Way

Your **occupation** is a node you own, and **you never stop owning it** — so all four Way nodes
stay on your frontier for the whole of a character's life. A Shade at level 5 may spend that level
taking **Way of Strength** and start down its trunk.

> **[CHANGED 2026-11-14] It used to be the root.** The Ways hung off Birth beside the origins and
> the occupations, so a brand-new character met all four before deciding where they were from.
> Creation is a sequence now — Birth, a place, a trade, then a Way — and the Ways moved behind the
> trade. The mechanism is untouched and so is everything this section promises: the anchor is one
> layer further out and it is just as permanently owned, because an occupation is `free` and
> exclusive and can never be given up.

Nothing special makes this work; it falls out of the geometry, and it costs exactly what it should.
A second Way starts at its trunk, so the level buys you an opening that a single-Way character got
free at level 1. You go **wider and one step shallower**, which is the trade worth having and the one
that needs no extra rule to enforce.

> The same geometry says an add-on's **fifth** Way is reachable by every existing character the moment
> it is installed, because it points at the root like the other four. Way of Faith was added to core
> this way and needed no change to §6 to do it.

## 6a. Way of Oblivion  **[BUILT 2026-12-11]**

**A Way of nothing but prunes.** It opens off the twelve occupations like the other four, so it is
on every character's frontier from the first level to the last.

```
                          ┌─ Unlearned ── Out of the Habit ── … ── Only What Matters   (10, a card each)
  occupation ── OBLIVION ─┤
                          └─ Set It Down ── Scar Tissue ── … ── As If It Never Was     (10, an injury each)
```

- **The Way node grants nothing.** It is a level like any node; walking into a Way is a decision.
- **Two lines of ten, each step after the last.** `oblivion.forget` prunes one action card, skill
  card or card nobody chose (the skill card since 2026-12-13, when every prune widened); `oblivion.mend` lifts one permanent injury. Walk either as far as you like and
  leave whenever you want: the next step stays on your frontier.
- **No titles.** Oblivion takes things away, so it never says who you are, and your title is still
  your deepest one elsewhere.
- **A step with nothing to remove is refused.** A card step needs a deck above its floor of 12 or a
  card nobody chose in it; an injury step needs a permanent injury that can be lifted. Until then
  the node shows as *later*, not *available* &mdash; it opens again the moment there is something to
  take away. This is the one place in the graph where a node's availability reads the character as
  well as the nodes they own (`needs`, read by `nothingToRemove`).

**Why a Way and not swaps.** The graph hands out forty-eight action cards, and before Oblivion it
had four prunes. The 20-card ceiling held a deck's shape, and with the ceiling gone (core-rules §8)
taking cards out needed a home. Bundling a prune into the card nodes would have made every growth
also a trim whether the player wanted one or not. A Way keeps the decision whole: **a trim costs a
level, the same level at any depth**, and a player who never wants one never meets it.

**Why ten each.** The deepest deck the other Ways can reach at level 14 is about 26 cards, ten over
the starter's sixteen. The injury line matches the card line rather than guessing how many Maimings
a long career collects.

**What a step cannot reach.** A bound Taint, which only its obligation lifts, and a card dealt by an
injury still on the sheet, which leaves with the injury. Both were already the rule (§4) and are
enforced since 2026-12-11.

**Why it is worth a level.** A smaller deck is better in a fight (core-rules §8: twelve cards pruned
well are worth twenty points on a long fight, twenty cards cost twelve), so a trim is real power and
it is priced as power: the level it takes is a level of new abilities you did not get.

**What it is not measured as.** The reward curve (§5b) and the capstone rule leave Oblivion out:
its nodes are one prune at every depth on purpose, so it is a price list and not a branch, and
nothing on it is walked *to*.

## 7. How many levels

However deep the graph runs. There is no level cap in the rules; there is a longest path through the
graph, and that is the cap.

**Level is the number of nodes you own**, not counting the root. Two level-6 characters have each
taken six nodes whatever route they walked, so "level 6" stays comparable and encounters can still be
pitched at a number.

> **This needs the graph to be depth-consistent.** If Thief's branch runs four nodes to its next
> specialization and Scout's runs six, two level-6 characters sit at different distances from their
> next title. Keeping branches level is a content constraint.

### 7.1 Depth consistency, measured  **[BUILT 2026-11-01]**

Checking it needed a **second notion of depth**, and the distinction is worth keeping:

| | Is | Wanted by |
|---|---|---|
| **Longest path** from the root | every edge points forward | the layout, so no title is drawn above its own trunk |
| **Cheapest legal route** | the smallest set you must own first | *this* section — it is what "level 6" means |

They part company wherever the graph stops being a tree. A node reached by a **crossing** has a long
route and a short one, and the longest path takes the long one. An **`all`** node needs *every*
prerequisite, so its cheapest route is not its shallowest predecessor but the **union** of all of
them — which is why **Assassin measured as a tier-2 title one level early** until this was built.
That was the measurement being wrong, not the content.

The graph as it stands: **Way roots at level 1, the titles off a trunk at 5, theirs at 8**, and a
title that needs two roads at once (Assassin) arrives later than either, on purpose (`all`).

> **And here §7 and §5a pull against each other.** *Depth takes commitment* is the device that makes
> a branch cost more, and costing more is exactly what breaks a level tier. So the rule is
> **one-sided**: no title may be **cheaper** than its tier — that is a shortcut into a branch — and
> one that is **dearer** must be dearer **on purpose**, by the `all` flag rather than by an uneven
> fan nobody noticed.
>
> One node is dearer today. **Assassin costs level 9 where its siblings cost 8**, because it wants
> two of Thief's three runs walked. That is [specializations.md](specializations.md)'s *"only an
> investment reaches Assassin"* showing up as a number, and the validator refuses any title that is
> dearer **without** the flag.

## 8. Add-on compendiums  **[BUILT 2026-11-01]**

> **The assembly exists now, and a world is a source.** `NODES` was one array read once at import,
> so the graph described here as *assembled at runtime* was in fact authored as one tree and nothing
> could change a node at all — not a sheet, not a macro, not the console. The engine now reads an
> assembled list, and core content is never written to; a world's own nodes join it at `ready`,
> which is the only moment a setting can be read.
>
> **Both prices this section names are charged.** Every prerequisite must resolve and the whole
> thing must stay acyclic, and a third comes with letting a world **replace** a node rather than
> only add one: two nodes with one id are two different things wearing a name an add-on depends on.
> A bad edit set is refused **whole** — a half-applied graph is worse than a rejected one, because a
> character derives everything from it.
>
> **And it is locked, because a graph is not a card.** Editing a node changes every character who
> owns it, with no event and no log line: everything about them derives from that list (§9). So
> authoring is a world setting, off by default, and the pane's editor does not exist without it —
> not a railing against a mistake, but a statement that the world is being **authored** rather than
> played. A node anybody owns cannot be removed at all, because removing it would not un-grant
> anything; it would leave the id pointing at nothing and the character would silently lose what it
> gave.


**A branch may be added from outside.** An add-on can hang new specializations off any existing node,
so *Way of Shade → Thief → …* can gain an *Infiltrator* branch that core never knew about, and a new
Way can hang off the root.

The thing that makes this work is a split between how the graph **reads** and how it is **stored**:

> It reads forwards — a node opens up its successors.
> It is stored backwards — **a node names the nodes it follows, and nothing names its successors.**

An add-on therefore ships nodes that say *"I come after `shade.thief`"*, and core content is never
edited, never re-released, and never has to know the add-on exists. The graph is **assembled at
runtime** from every installed pack rather than authored as one tree, and a character's frontier is
every node whose prerequisite list contains a node they own.

Two consequences:

- **Node ids are a public interface.** `shade.thief` is a name an add-on depends on, so it is renamed
  about as freely as a database column.
- **The graph needs validating, not just loading.** Every prerequisite must resolve and the whole
  thing must stay acyclic. Both are cheap offline checks and belong in `test/validate.mjs` beside the
  ones already there.

§1's cross edges add four more, each of them cheap and each checking a claim this document currently
only asserts:

| Check | Refuses |
|---|---|
| **Siblings** | two nodes sharing *any* predecessor in the same cell (§5a.1) |
| **Dominance** | a node behind an `exclusive` node that does not require it |
| **Past a title** | a cross edge arriving at a minor node of another branch |
| **The cell halves** | a cross edge onto a title matching the source on both halves, or on neither |

Depth consistency (§7) and *sideways, not up* are the same check twice, and both should **warn**
rather than refuse: an uneven fan is sometimes the content's own shape, and Way of Faith's is, on
purpose.

## 9. How it is stored

Nodes are **content, not code** — the same rule the rest of the tuning follows
([design-direction.md](archive/design-direction.md)).

| Field | Holds |
|---|---|
| `id` | stable, namespaced: `shade.thief.assassin` |
| `after[]` | the node ids this may follow; **any one** of them being owned is enough |
| `exclusive` | the exclusion **family**, if this choice closes its rivals — `"faith"` |
| `creed` | the sub-group within that family; nodes of the same family but a different creed close (§3) |
| `title` | the class title this confers, if it is a specialization node |
| `grants[]` | the reward, fixed |

A character's **closed** set derives from the owned list and nothing else: for each `exclusive` family
the character owns a node in, every node of that family whose `creed` differs from theirs is closed.
Nothing extra is stored, and a family whose nodes all carry distinct creeds collapses to the plain
one-and-only-one group.

A character's owned node ids determine their **level, title, frontier, and stat grants**. A change to
a node's stat grant applies to every character who owns it.

> **[BUILT 2026-11-01] This paragraph is a promise the implementation can break in one line.** The
> character data model stores `health.base`, `handSize.base`, `actionDeck.base`, `spellSlots.base`,
> `carry.base` and `rest.max` — which is exactly the list of things §4 hands out. Had the level-up
> written `+1 Health` onto the sheet, two characters who took the same node could silently differ
> and a corrected node would fix neither.
>
> The numbers flow through the
> accumulator `prepareDerivedData` already used for features and worn gear: a node granting Health
> is summed by the line that sums a ring granting Health. The level, the title and the Ways a
> character has walked are derived too.
>
**Cards and slates record which node delivered them.** A node's menu
or prune offer lets the player choose the result. A cancelled choice leaves the node owned and the
reward pending. Character repair can complete pending grants and confirmed prunes. It lists unused
prunes for review.
A reward still counts as delivered after its card is pruned or its item is sold. Repair flags
ambiguous rewards on older characters for review.

In Foundry, the active GM's client records advancement. If a player takes a node, its reward
choices open for that player. The server allows one advancement operation at a time for a
character, including across sessions signed in as the same GM. Advancement pauses when no GM is
connected.

If a GM browser closes during advancement, its lock can remain. After that session has stopped
and the three-minute request window has passed, the active GM can run
`await game.cardrpg.clearAdvancementLock(game.actors.getName("Character Name"))` and confirm.
Character repair can then resume recorded rewards.
>
> **[2026-11-01] The same asymmetry decides where a Signature's numbers live.** A feature or
> item slate is a document too, so a figure written on one is a figure that can be deleted.
> Half-mage's *One Trick* is *"2 spell slots, and you may prepare from any one school"*: the
> **two slots sit on the node** and the **sentence sits on the slate**. A granted slate carrying
> a number would put part of a character outside the guarantee this section makes, so none of
> them does, and the validator refuses one that tries.

## 10. Open

- **[HALF BUILT 2026-11-01]** The graphs themselves. **Way of Shade and Way of Strength are
  wired** — 81 nodes, 26 titles, 52 minor nodes at the 1-in-3 bespoke ratio, five crossings, and
  both Ways' Signatures and Tactics as content a node hands over. Way of Mind and Way of Faith are
  still a root node each.

  What the two built Ways still owe: the **depth consistency** §7 asks for is unchecked, and each
  Way's own card pool ([way-cards.md](way-cards.md) §3.2, §3.3) is unbuilt — every minor node draws
  on the six common cards instead, which is why no minor node yet grants anything that Way-specific.
- **[BUILT 2026-11-01]** A node that requires **all** of its prerequisites rather than any one.
  §5a leans on this — it is how depth takes commitment, and without it every title is one node deep
  — and §1's **dominance** invariant leans on it too: the flag is the only thing that stops a cross
  edge from handing out what an exclusive choice closed. It is the `all` flag on a node, and
  **Assassin is the first node to carry it**: two of Thief's three runs walked, not one, which is
  [specializations.md](specializations.md)'s *"only an investment reaches Assassin"* in data.

  > One thing it changes, found while implementing it: an `all` node's several predecessors are
  > **requirements, not routes**, so none of them is a cross edge. The cell test asks which half two
  > nodes share, and that question has no meaning for a prerequisite you must have anyway.
- **[RULED 2026-12-12]** Whether **item** rewards overlap awkwardly with loot. A Way granting
  signature gear is good; a Way granting what the party would have found anyway is a dead node.
  **So a levelled node grants ordinary gear only as the tool of a training it grants alongside**
  (Lockpicks with *lockpicks*, a Repair Kit with *armour and its repair*): the training is the
  reward and the tool saves a trip to the market. Signature items and ritual recipes are never
  loot and are always allowed. The six such nodes all qualify, and the validator holds the rule.
- **[RULED 2026-12-12]** A second Way costs **the level and nothing else**, and there is **no cap**
  on how many Ways one character may walk. §6's geometry is the price: the trunk a single-Way
  character got free at level 1 costs a level here, and every Way after the first leaves you wider
  and one step shallower. A cap or a surcharge would be a second rule charging for what the first
  already charges for.
- **[RULED 2026-12-12]** Which groups beyond **faith** should be exclusive. It is a sharp tool:
  every group spent is a door a character can never open, so the list should stay short enough to
  name in a sentence. **The sentence is: origin, background, faith, order and element.** Your
  birthplace, your trade, your god, your order and your element are each one thing for good. A
  sixth family needs choices that are **mutually exclusive in the fiction**, the test
  [specializations.md](specializations.md) already applies, and not merely choices that would be
  strong together. **All five are in the graph** since 2026-12-13, when element got its nodes:
  five *Sworn to* nodes after Elemental Magic ([specializations.md](specializations.md), Open).
- **[RULED 2026-12-12]** A one-off exclusion — *this* node closes *that* one, with no group — is
  **not** a thing the graph has. The group covers the known cases and extends cleanly; a one-off
  does not, and two nodes that should close each other are a family of two.
