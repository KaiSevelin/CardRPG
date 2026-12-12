# Rules review, December 2026: the change list

What a read of the Player's Handbook against `core-rules.md`, `conditions.md` and the engine turned
up, and what is to be done about each. Every finding carries one status:

- **DECIDED** — the designer has ruled; the ruling is quoted and the change follows from it.
- **OPEN** — needs a ruling. The **recommendation** is what will be built unless it is overruled.
- **FIX** — no design question in it; the book is wrong or silent and the fix is mechanical.

Line numbers are `players-handbook.md` unless another file is named, as of commit e97a63b.

---

## A. Contradictions

### A1. When a reaction is ready — DECIDED
- **Finding.** Ch 7 (:459) "The rest of your hand stays in front of you, ready to react" against
  ch 9 (:650) "When your turn is over, the rest of your hand turns sideways on its own."
- **Ruling.** *Reactions are off by default and live once turned. Chapter 9 is correct.*
- **Change.** Rewrite ch 7 :459 and ch 1 :90 to match ch 9.

### A2. What a Brace does — DECIDED (by R2: Brace is removed)
- **Finding.** The Brace row (:587) says *reduce a serious hit by 1*; the Endure row (:585) says
  *where a Brace halves what lands*. The engine does both: against a hit a Brace is worth
  `defaults.brace` = 1, and against a failed save it turns the Fail into a Partial
  (`resolve.mjs` ~2840), which for a trap is half the damage.
- **Recommendation.** Keep the engine's two arms and say both: *Against a hit, a Brace takes 1 off.
  Against a failed save, it turns the Fail into a Partial.* Endure's row then reads "where a Brace
  turns a failed save into a Partial, this stops it".

### A3. What counts toward a Wound — DECIDED
- **Finding.** :1447 "5 or more damage from a single hit (after armour)"; core counts Health
  actually lost after armour, Block and reactions; the ch 8 example uses core's reading.
- **Ruling.** *A Wound when a player takes 5+ damage or drops to 0*, where "takes" is **Health
  actually lost, after armour, Block and reactions**, from **any one source at once**: a hit, one
  condition tick, one trap, one fall.
- **Change.** Ch 19 :1447 and the quick reference :3445 say so. Core :2377–2380 loses its carve-out
  that ticks, ground, traps and Taint Wound only at 0. Engine: the Wound check must run on ticks,
  traps and falls, not only on hits.

### A4. Whether a Cast draws fate — DECIDED
- **Ruling.** *A damaging spell draws fate. A Critical on a damaging Cast draws from the critical
  deck, like a weapon's. Rewrite the art to make it more generic.*
- **Change.** Ch 10 :673 becomes "Strike, damaging Casts and healing draw Fate." Ch 11 :702: "On an
  attack **or a damaging Cast**, draw from the critical deck."
- **The critical deck made generic.** Its seven faces (`harm.mjs` `CRIT_EFFECTS`): *Through and
  Through*, *Find the Gap*, *Off the Feet*, *Driven Down*, *Stove In*, *Turn the Edge*, *Both*. The
  effects already read for any blow; the names and pictures read for a blade. Each face gets a
  name and an art direction that fit a spell as well as a sword (the blow, the bolt, the word all
  find the same gap), and the seven pieces are redrawn.

### A5. When a defensive reaction fires — DECIDED
- **Ruling.** *Use chapter 9.* A defensive reaction answers a serious hit: one that would Wound or drop you.
- **Change.** Ch 8 :546 "fires only when it changes the outcome" is rewritten to ch 9's rule.
  Note the engine's `worthIt` (resolve.mjs ~2940) implements ch 8's rule and must change with it.

### A6. Every card has a reaction — DECIDED, scope OPEN
- **Finding.** Ch 6 gives *Heavy Swing* a Parry it does not have, and drops its "ignores 2 armour".
- **Ruling.** *Heavy Swing, like all cards, should have a reaction. Verify that all cards have one.*
- **Audit.** **85 of the 124 action cards print no reaction** and lean on Brace:
  Warrior deck 6, Shade deck 6, Caster deck 6, common pool 5, Strength pool 20, Shade pool 17,
  Strength signatures 7, Shade signatures 6, Faith cards 4, Faith signatures 3, Mind cards 5.
  The eight reactions in use: Sidestep 12, Parry 7, Use 6, Block 5, Overwatch 4, Bodyguard 3,
  Heckle 1, Counter 1.
- **Open.** See **R1–R2** in section D. (Spells sit in slots, not the hand, and are not counted.)

### A7. A shield's "+1 for being a shield" — DECIDED
- **What it was.** The *Block* reaction was worth the shield's Defend **plus 1** (`rule.bonus`), so
  one Wooden Shield blocked 2 as a stance and 3 as a reaction.
- **Ruling.** *Use the shield's Defend value; if no shield is equipped, Block 0.* The +1 goes.
  A Block reaction with no shield equipped is worth 0, so it does not trigger and the card is kept
  (R2). Ch 8 :541 and ch 9 :589 are rewritten; the Shield Up example in ch 8 takes 2 off, not 3,
  and its arithmetic is redone.

---

## B. Missing rules

### B1. The fate deck — DECIDED (fix)
- **Ruling.** *Fix the fate deck.*
- **Change.** Ch 11 gains the **Wild** row: no swing, resolves at plain value, does not reshuffle,
  sends the table to the Wild Magic deck. Ch 11 states the draw order under advantage
  (Miss < −2 < … < +2 < Critical) and where a Wild ranks (as 0). Ch 7 says a Miss or Critical drawn
  for initiative reshuffles.

### B2. The Wild Magic deck — DECIDED (fix)
- **Ruling.** *Fix the Wild Magic deck.*
- **Finding.** Twelve cards already exist in content and the engine (`cards.mjs`, `decks/fate.mjs`)
  and core-rules (:1595). The handbook never prints them.
- **Change.** Ch 11 gains the deck: what sends you there, the twelve faces, that it is shared by the
  world and cycles. Rename the **skill** "Wild cards" (:1205, cards that match every approach) to
  remove the clash — see **N4**.

### B3. Monsters have fate decks — DECIDED (fix)
- **Ruling.** *Monsters should have a fate deck.* (They do, one per type, `setup.mjs`.)
- **Change.** Ch 7 and ch 11 say so: one fate deck per creature type, shared by every creature of
  it; initiative and their Strikes draw from it.

### B4. How a condition lands — DECIDED
- **Ruling.** *A condition riding an attack needs both the hit and a failed save.*
- **Finding.** Core-rules :1804 says it lands with the hit, no check; ~30 cards print a save on a
  Strike-borne condition anyway (*Sweep the Leg*, *Net*, *Lightning*…).
- **Change.** Ch 14 states it. Core :1804 is reversed. A Strike-borne condition with no printed save
  gets one (audit list to follow).

### B5. A Partial save on a condition — DECIDED
- **Ruling** (the recommendation, accepted). Stated in ch 14: **a Partial halves the duration,
  rounded down; at 0 it does not land.** A card may name a lesser condition instead (*Grappled (2),
  or Slowed (1) on a Partial*), and the lesser keeps its own printed duration. **Intensity is not
  halved**: Poisoned 2 (2) on a Partial is Poisoned 2 (1).

### B6. Applying a condition again — DECIDED
- **Ruling.** *Applied again adds the new duration to the current*, **to a ceiling of 3**; **intensity
  takes the higher**, it does not add. Piling on lengthens a condition, it does not strengthen it;
  *The Second Dose* stays the one card that escalates on purpose.
- **Change.** Ch 14 states it. Core :1761–1768 and `conditions.md` §6 ("max of each number, clock
  restarts") are rewritten. Engine: the condition merge in `resolveCondition`.

### B7. Who ticks a condition nobody made — DECIDED
- **Ruling** (core's rule, accepted). **A trap, fire, gas or ground counts the affected figure as the
  creator**, so it ticks at the end of their own turn; **if the creator leaves the fight** (dies or
  flees), its conditions tick on the affected figure's turn instead.
- **Change.** Ch 14 :827 gains both sentences.

### B8. The notation *Poisoned 1 (2)* — DECIDED (fix)
- **Ruling.** *Intensity 1 for 2 rounds.*
- **Change.** Ch 14 explains it once, beside the three valued conditions.

### B9. Reactions: how many, and do they stack — DECIDED
- **Ruling.** *All relevant cards' reactions are triggered, and they stack.*
- **Change.** Ch 9 replaces "the best reaction your hand can offer fires" with: every live card
  whose reaction answers the trigger fires, and their reductions add. Core :437 ("one reaction per
  trigger… Parry and Brace never stack") is reversed. Engine: `reactionOptions` → all, not best.
- **Brace** no longer exists (R2), so the question of a Brace stacking is gone.

### B10. The conditions the handbook never explains — DECIDED
- **Finding.** Cards apply **Blessed, Cursed, Graven, Imbued, Rallied, Steadfast**; and the openings
  **Wet, Marked, Judged** have no row in the ch 14 table (only Off-Balance does). *The Long Prayer*
  (:2825) says "Blessed for the round" though Blessed has no duration.
- **Ruling** (the recommendation, with one change). Ch 14 gains these rows:

  | Condition | Does | Ends |
  |---|---|---|
  | Blessed | a temporary Critical shuffled into your fate deck | when it is drawn, or Lifted |
  | Cursed | a temporary Miss shuffled into your fate deck | when it is drawn, or Lifted |
  | Imbued | your god's bonus on your Casts | after 3 rounds |
  | Rallied | Defend +1 while within reach of **the rally's source** | when you leave its reach |
  | Steadfast | your Health cannot drop below 1 | end of the creator's next turn |
  | Graven | your tattoo's bonus | never: permanent |

  *Rallied names the source of the aura, not "a standard": a banner, a Marshal, a war-horn are all
  sources.* The openings get a sub-table: **Wet, Off-Balance, Marked, Judged** do nothing by
  themselves, a card that reads one does something more, never resisted, cannot be shaken off;
  Off-Balance alone also zeroes Block, and Wet cancels Burning. Ch 11 points to Blessed and Cursed.
  *The Long Prayer*'s prose becomes "until the Critical is drawn".

### B11. Weapon classes — DECIDED
- **Ruling.** *Mark every weapon Light, Medium or Heavy*, with:
  - **Light** — can be struck with off-hand (*Off-Hand Blow*, *Second Knife*, *Off Hand* need a
    Light weapon in the other hand); thrown if also tagged thrown.
  - **Medium** — the default; no rule of its own.
  - **Heavy** — read by *Strong* and *Shatter*; **a Heavy weapon cannot be used with an off-hand
    weapon at all** (not only "is not itself the off-hand").
  - **Monster natural weapons get a class by the same test**, so one rule covers every weapon.
- **Today.** 26 tagged heavy, 3 light (Dagger, Balanced Dagger, Net), 30 unclassed. Most of the 30
  become Medium; candidates for Light: Thrown Stone, Nip, Mandibles, Claws; for Heavy: Mole Pick,
  The Club of Vax, Trident. The engine reads only `heavy` (Strong, Shatter) and bare hands as light.
- **Change.** Content tags every weapon; the item table gains a Class column; ch 21 states the
  three classes; the off-hand cards check for Light and refuse beside a Heavy.

### B12. The Cutpurse card *Lift* — DECIDED
- **Ruling.** *Rename it* to **Up the Sleeve**. "Lift" stays the keyword for removing a condition (B13).
  *Light Fingers* (a common card and the Cutpurse tactic) and *Sleight* were already taken.
- **Change.** `way-shade.mjs` :371, its node signature (`nodes.mjs` :713), blurb, art key
  (`cards/shade/lift` → `up-the-sleeve`, file renamed, not redrawn), handbook rows, validator pins,
  and a migration for worlds that hold the old card.

### B13. Shake Off N, and Lift — DECIDED
- **Ruling.** *Shake Off N takes N duration off the last negative condition* — the last
  **shakeable** one, skipping openings, Cursed, Unconscious and Burdened/Overloaded; **no
  carry-over**, the leftover is lost. **Lift** is defined beside it: remove one named condition
  outright, whatever its duration.
- **Change.** Ch 14 :853 states both. *Steady the Hand* becomes "Shake Off 1, Compelled only" (the
  Antidote's form); *Shake It Off* gets wording that says what it really removes.

### B14. "Hit", "within reach", conjured figures — DECIDED
- **Rulings.** *A hit is when a weapon hits. Within reach means weapons need a reach. A conjured
  figure is a reference to a monster document.*
- **Hit.** **Any Strike that does not draw a Miss is a hit**, even if armour and Block take it to 0.
  A condition riding it still needs the failed save (B4).
- **Reach.** **Every weapon has reach 1 unless it prints more; bare hands reach 1.** "Within reach"
  (Bodyguard, Mend, Use) means within your equipped weapon's reach. The item table prints reach on
  every weapon.
- **Conjure.** *Conjure* names the monster document the figure is built from.

### B15. Bare hands — DECIDED
- **Ruling.** *Bare hands Strike 0 (fate is what makes any damage). A feature raises it to 1.*
- **The feature.** **Bare-Knuckle**: *your bare-handed Strike is 1*, granted by the **Street Fighter**
  specialization beside *Get a Grip* and *The Alley* — the one build whose Signature already reads
  bare hands (its description says "bare hands at Strike 1", which this keeps true).
- **Change.** Engine bare hands (resolve.mjs ~130) Strike 0, 1 with the feature; ch 7 :462 and ch 24
  :2337; the new feature in content, node, handbook and validator.

### B16. Reacting to a failed save — DECIDED
- **Ruling.** *Use Endure.* With Brace gone (R2), **only an Endure ward answers a failed save**, and
  it stops it outright. Wards are a prepared Mind or Faith spell, which makes answering a save the
  casters' part of the party. Ch 9's Endure row loses "where a Brace halves what lands"; the trap
  procedure (:1358) loses its Brace sentence.

### B17. Character creation cannot be finished — DECIDED
- **Finding.** No starting action deck for a home-made character (only the three starter decks), and
  starting gold is defined as "your character's starting gold" (:402).
- **Ruling (deck).** **The Way gives its starter deck**: Strength → Warrior, Shade → Shade, Mind and
  Faith → Caster. A Faith deck of its own goes to `ideas.md`, not into this change.
- **Ruling (gold).** *The background decides starting gold, split between origin and occupation,
  as fixed numbers.* Each of the fifteen origins and twelve occupations prints a fixed amount, and a
  character starts with the sum. Sized against the kit each already gives, so that nobody starts
  able to buy a Healing Potion (50): a richer district and a moneyed trade together land near a
  weapon's price (15–25), a poor one near nothing. The figures are set when written and listed here.

### B18. Surprise, initiative order, other ports from core — FIX
- Surprise (core :184), the NPC fate deck at initiative (core :111), refill-then-intent order
  (core :82–87), death's "one instance of damage does one thing" (core), rests not in combat or a
  challenge, Compulsion and Maiming defined, injury results given effects (core :3119–3131),
  Invisible's "an area still reaches you".

---

## C. Rules that break the pattern

### C1. Missing saves on offensive spells — DECIDED
- **Ruling.** *"No save" sparingly for offensive spells; otherwise every spell has a save*, by one
  test written into the rules: **a spell that only sets up — an opening or a ground — is No save;
  anything that costs the target something on its own has a save.** Help cast on an ally (heals,
  Blessed, wards) prints no save line.
- **Keeps "No save".** *Name the Guilty*, *The Writ* (Judged), *Slick* (Off-Balance ground), *Rain*
  (Wet).
- **Gains a save.** *The Lesser Name*, *The True Name*, *The Binding Circle* (values in C3), *The
  Evil Eye*, *The Silent Hour*, *The Crooked Word*, and any other offensive spell an audit finds bare.

### C2. One way to write a save — FIX
- Seven phrasings in use ("(Might save 5)", "resist Might 5", "Might 5 resists", "resistance DC 9",
  …) and "DC" is never defined. Everything becomes **(Might save 5)**; the doubled clause becomes
  **(Might save 9 against Off-Balance targets)**.

### C3. The Names and Compelled — DECIDED
- **Finding.** *The Lesser Name* / *The True Name* promise "does what you said / tell it"; Compelled
  only forces the primary onto its compeller. *The Binding Circle* promises "what is inside does not
  leave it" and applies **Halted (2)**: two lost turns, no save.
- **Ruling** (the recommendation, accepted). Compelled stays; the Names' prose says what Compelled
  does (the named thing turns on you). *The Lesser Name* **Presence save 5**, *The True Name*
  **Presence save 7**. *The Binding Circle* applies **Grappled (2), Lore save 7**. Halted stays a
  crit (*Driven Down*) and Grey-Hour effect.

### C4. Prose durations — DECIDED
- **Ruling.** *Heckle and Stand Where I Stand: "until the end of your next turn".*
- **Change.** Also *Not Here* (ends "when you attack", not "or are attacked"), and *The Silent Hour*
  prose made to say Dazed.

### C5. Traps — DECIDED
- **Ruling (duration).** *Traps should have a duration.* Grappled, Poisoned 1, Slowed, Disarmed trap
  faces get **(1)**, as the other faces already have.
- **Ruling (save).** **Trap saves double fate like every save, against Normal 5.** The four-wide
  Partial band was sized for a doubled card (skill-rules :219–245); a single card against it lands
  85% Partial at two below, so traps were half-damage machines by accident.
- **Considered and rejected: two cards summed for every save.** Measured against the real deck it
  smooths the even-only steps of a doubled card, but doubles Miss and Critical to ~9–10% each (a
  9% Fail floor at +2), narrows the swing (0.99 against 1.33), runs the fate deck down twice as
  fast, and needs new rules for a Miss with a Critical and for advantage. If the paired margins
  ever matter, bonuses in steps of 2 are the cheaper fix.
- **Change.** Ch 17 :1216, ch 18 :1355, quick reference :3438, skill-rules :501. **The engine
  already doubles it**: the trap save goes through `resolveFateCheck` (resolve.mjs ~5813), which
  applies `CHECK_SWING`. Only the book was wrong.

### C6. Casting with an enemy adjacent — DECIDED
- **Ruling.** *Casting with an enemy adjacent gives disadvantage*, in two forms of one idea: **a Cast
  that draws fate draws it with disadvantage; a save-only Cast gives its target advantage on the
  save.** Help cast on an ally or yourself is untouched.
- **Change.** Ch 13 :801 ("A ranged Strike or area Cast has disadvantage…") becomes "A ranged Strike
  or any offensive Cast"; core §11 "Ranged in melee" likewise. Engine: `advantageFor`'s adjacency
  arm (resolve.mjs ~1010) widens from `ranged || area` to every offensive Cast, and the save path
  gains the target-side advantage.

### C7. Catch Breath in a skill challenge — DECIDED
- **Ruling.** The challenge one is renamed **Regroup**; its effect is unchanged (Pressure +1, reshuffle
  the skill discard, set 1 card aside as Spent, draw up). *Catch Breath* means only the fight's +2
  Stamina.
- **Change.** Ch 17 :1279, skill-rules, and any engine label or chat line that says it.

### C8. Smaller pattern breaks — FIX
- Reaction Stamina cost stated four ways (:569, :593, :642, :650); ch 8's "9 of 14" only works if a
  reaction costs 1 — say so once, in ch 9.
- **DECIDED — Mind vs Faith, and Fagar.** Ch 3's "Mind paid once, Faith every single time" is not
  what the game does: both prepare into slots, both stay spent until a long rest, and both carry
  printed per-cast costs (12 of 87 Mind spells, 7 of 57 Faith). **(a)** Ch 3 is rewritten to the
  real difference: Mind *learns* formulas from any school and pays in its own body (Health,
  Wilds); Faith *receives* miracles from one god, fewer to choose from, and binds you to its
  Obedience for life. **(b)** New general rule in ch 16: **you may prepare the same spell in more
  than one slot.** Fagar's Obedience ("each miracle may be cast once per fight") then restricts
  something: a Fagar priest cannot double up.
- *Prepared Cast* "spend 1 Stamina" reads as an extra point.
- A Critical on a check, a Miss on a check, and the Critical's minimum 1 vs Block.
- "A condition you inflict runs out at the end of your next turn" (:862) is true only at (1).
- Off-Balance and Exposed paired at :921 but only one is an opening — say why.
- Origin features missing from step 1; facing has no timing; Overwatch lane at 3 squares; spell
  slots at creation; "strength" as Way and as spell size.

### C10. A doubled fate card must show as doubled — DECIDED
- **Ruling.** *It should be visible in the GUI when fate cards are worth double.*
- **Today.** The skill-check message already says it: "Fate: **+1 ×2 = +2** → 7 against 5"
  (resolve.mjs ~5516, `CHECK_SWING`). **Every save hides it**: the condition save (~6157), the trap
  save (~5889) and Trade Places (~1292) print the card's face beside the total, so the chat reads
  "resists with Agility 3 +1 = 5" and the sum looks wrong.
- **Change.** One helper, used by every check and save line, that writes the card as
  **+1 ×2 = +2** (a Critical or Miss as its name, a 0 as +0, since nothing doubles). The fate card
  shown in the draw display (`fateshow.mjs`) gains a **×2** badge when it is drawn for a check or a
  save, and nothing when it is drawn for damage, so the table can see which kind of draw it is
  before reading the total. A live probe checks the badge on a save and its absence on a Strike.

### C9. Designer docs drifted — FIX
- `conditions.md`: counts (twenty-one, fourteen, "only two", Shake Off "12"), Overloaded's stale "2
  random cards Spent", Rallied/Steadfast/Graven/Imbued/Heckled missing from §5, "no consumable Shake
  Off exists" (the Antidote does), Find the Gap odds.
- `core-rules.md`: "all nineteen" (:1775), "There is no hold person" (:1881) with Halted in the game,
  Judged as an opening "nothing reads" (:1856).
- `config.mjs` :349 comment: Exposed "armour counts N less".

---

## D. Build plan — DECIDED

All open questions are answered. Four batches, each tested (validator, node tests, one live run)
and offered for commit on its own:

1. **The 85 reactions, reviewed before built.** Every assignment drafted into section E (card →
   reaction, one-line reason); no content touched until the designer has vetoed what they will.
2. **Engine and rules together.** Brace removed (R2), all reactions fire and stack (B9), Block is
   the shield's Defend (A7), Wounds from Health lost by any one source (A3), Casts draw fate and
   crit (A4), Partial saves, re-application and creatorless ticking (B5–B7), the hit (B14), trap
   saves doubled in the book (C5), casting in melee (C6), bare hands 0 (B15), Regroup (C7), a
   doubled fate card shown as doubled (C10). Each lands with its
   handbook text and live probes, so the book and the engine never disagree in a commit.
   **BUILT 2026-12-11**, with Shake Off taking the last condition (B13) and *Bare-Knuckle* (B15)
   brought forward from batch 3 so bare hands at 0 never shipped without it. Its art is queued
   (unticked in the art list). Validator, 92 node tests, sim regressions and 1465 of 1465 live
   checks pass.
3. **Content.** The approved reactions, saves and No save (C1–C3), weapon classes and reach (B11,
   B14), starting gold (B17), *Up the Sleeve* (B12), *Bare-Knuckle* (B15), the conditions table
   (B10), the fate and Wild Magic decks in the book (B1–B3), trap durations (C5), prose fixes (C4).
   **BUILT 2026-12-11**, with C8 and the B18 ports from core. What it settled along the way:
   - **All 124 action cards print a reaction**, the 85 of section E as approved.
   - **Saves.** Every offensive spell that costs the target something has a save. *The Crooked
     Word* stays No save, because Off-Balance is an opening and C1's test makes an opening No save.
     *The Kingmaker's Draught* gained a Might save 9, because what it does costs the target on its
     own. Its old "no save" line is gone.
   - **Weapon classes.** Every weapon is Light, Medium or Heavy. Trident, *The Club of Vax* and the
     Mole Pick are Heavy, so an off-hand card refuses beside them. The two NPC weapons' art briefs
     were rewritten so they stop reading as twins, and their drawn art is unchanged.
   - **Conjure.** *The Risen Rank* and *Call the Unquiet* raise a new creature, the **Risen
     Corpse** (6 Health, a feral grappler). *The Grave's Bargain* stays open. Its art is queued.
   - **Starting gold** is printed on every origin (0–10) and occupation (0–12), and a character
     starts with the sum, 0 to 22 across the pairs the graph allows. It is a node reward written
     with its record in one update, so a retried take never pays twice. A repair only names it for
     review, since a character from before may have been given coin by hand.
   - **The same spell in more than one slot** (C8b) is a count of copies on the spell. Each copy is
     one cast, the last one drains it, a long rest refills them, and the sheet has **Prepare
     another**. Fagar's once-per-fight is still a rule the priest keeps, not one the engine enforces.
   - **Facing** is turned on your own turn, freely, and held until the next. That timing was
     missing (C8), and this is the plainest rule that fits a token you rotate.
   - The Way gives its starter deck. A Faith deck of its own is in `ideas.md`.

   Validator, 93 node tests and sim regressions pass. The first live run had **1464 of 1465** and
   its failing check did not show in the part of the output that was kept. The run straight after
   passed **1465 of 1465**, so the miss looks intermittent, but it was not identified.
4. **Docs and art.** `conditions.md` and `core-rules.md` drift (C9); the critical deck renamed and
   re-directed (A4), then shot.
   **BUILT 2026-12-11**, all but the shoot.
   - **C9.** `conditions.md` counts twenty-eight conditions and lists Rallied and Steadfast in §1,
     with the five missing flag rows in §5. Intensity is three, not two. The removal table adds
     Graven's *nothing* and Shake Off's 18. Overloaded costs Stamina. *The Weak Spot* is 2 in 12,
     and the open question about a consumable Shake Off is closed by the Antidote. `core-rules.md`
     now says twenty-eight, names Halted as the one "hold person", and lists Judged's readers.
     Exposed's comment in `config.mjs` says 0.
   - **A4.** The seven faces are renamed so they fit a spell as well as a blade:

     | Was | Now |
     |---|---|
     | Through and Through | **Full Force** |
     | Find the Gap | **The Weak Spot** |
     | Off the Feet | **Thrown Off** |
     | Driven Down | **Stopped Cold** |
     | Stove In | **The Armour Gives** |
     | Turn the Edge | **The Weapon Gives** |
     | Both | **Twice Over** |

     The art directions keep the cause out of frame. The old pictures moved to the new paths, so
     a world still shows one, and all seven are marked for a reshoot in `test/art-reshoot.json`.
     `node test/art-shoot.mjs --all --failed` redraws them. A world's critical deck picks up the
     new names on its next setup run, as it does any content change.

   Validator, 93 node tests, sim regressions and 1465 of 1465 live checks pass.

**Every question was answered by the designer on 2026-12-11.** R1–R2, A2–A7, B5–B17, C1, C3, C5–C8.

## E. The 85 reactions — BUILT (batch 3, 9d01784)

Every action card with no printed reaction, and the one it would get. Strike out or change any row;
nothing is built until this table is approved. Sidestep prints its distance (1 unless the card is
about running). **Requirements still apply** (R2: a reaction that cannot answer keeps the card):
Parry needs a weapon with Defend, Block a shield, Use a usable item within reach, Overwatch a
ranged or thrown weapon, Counter a weapon of reach 2+ that can hit adjacent. The three starter decks
are checked against their starter kits (Longsword and Wooden Shield; Dagger; Fire Wand): every
starter reaction can fire with what the starter carries, Use given a belt item.

| Reaction | Cards before | Added | After |
|---|---|---|---|
| Parry | 7 | 17 | 24 |
| Sidestep | 12 | 12 | 24 |
| Use | 6 | 11 | 17 |
| Heckle | 1 | 13 | 14 |
| Overwatch | 4 | 10 | 14 |
| Block | 5 | 7 | 12 |
| Bodyguard | 3 | 8 | 11 |
| Counter | 1 | 7 | 8 |
| **Total** | 39 | 85 | 124 |

| Deck | Card | Reaction | Why |
|---|---|---|---|
| Warrior deck | Heavy Swing | **Parry** | the blade that swings also turns a blow; ch 6 already teaches it so |
| Warrior deck | Lunge | **Parry** | the point is already out; a Longsword parries, it cannot Counter |
| Warrior deck | Draw Steel | **Parry** | steel in hand |
| Warrior deck | Second Wind | **Use** | a draught off the belt as the blow lands |
| Warrior deck | Taunt | **Heckle** | a word as they close |
| Warrior deck | Weapon Swap | **Use** | the hand is already at the belt |
| Shade deck | Open Vein | **Sidestep 1** | cut and step; a dagger has no Defend to Parry with |
| Shade deck | Slip In | **Sidestep 1** | along the wall and away |
| Shade deck | Draw the Knife | **Overwatch** | the drawn knife is thrown at whoever walks in |
| Shade deck | Bind the Wound | **Use** | the cloth is already in your hand |
| Shade deck | Jeer | **Heckle** | the jeer is the card |
| Shade deck | Off Hand | **Use** | the other hand is free for the belt |
| Caster deck | The Sharp Word | **Heckle** | a sharp word as they close |
| Caster deck | Step and Word | **Sidestep 1** | two steps out of reach is the card |
| Caster deck | Hand and Word | **Use** | the free hand finds the belt |
| Caster deck | The Second Breath | **Use** | borrow against tomorrow |
| Caster deck | The Crooked Word | **Heckle** | one syllable at their feet |
| Caster deck | The Long Word | **Sidestep 1** | a step back to finish it; a wand cannot Parry |
| Common pool | Off-Hand Blow | **Parry** | two blades, one of them free to turn a blow |
| Common pool | Dig In | **Block** | set the shield and take it |
| Common pool | Say the Words | **Heckle** | said at them |
| Common pool | Blade and Word | **Parry** | steel in one hand |
| Common pool | Follow the Verdict | **Bodyguard** | one names, another answers: a pair card |
| Faith cards | The Arm Across | **Bodyguard** | an arm across the man beside you |
| Faith cards | The Vow Spoken | **Heckle** | said out loud, in front of everyone |
| Faith cards | The Long Prayer | **Bodyguard** | someone else's name in it |
| Faith cards | Nothing Between | **Block** | the wall, held up |
| Faith signatures | The Writ | **Heckle** | named, with no appeal |
| Faith signatures | The Long Silence | **Block** | stand still behind it |
| Faith signatures | The Scourge | **Parry** | the scourge turns the blow |
| Mind cards | The Prepared Word | **Overwatch** | decided hours ago; fires only with a ranged weapon |
| Mind cards | The Long Formula | **Use** | the hand is lighter after |
| Mind cards | Across the Room | **Sidestep 1** | no closer |
| Mind cards | Past the Shield | **Parry** | the staff in the way |
| Mind cards | The Last Word | **Heckle** | the last word |
| Shade pool | Pass the Kit | **Use** | the kit is in your hand |
| Shade pool | Call the Shot | **Overwatch** | pick your man and keep him picked |
| Shade pool | Find the Seam | **Parry** | blade work |
| Shade pool | Half-Hilt | **Parry** | hand on the blade |
| Shade pool | Round the Shield | **Overwatch** | a thrown knife |
| Shade pool | Between the Plates | **Sidestep 1** | out of the way of the plates |
| Shade pool | Take the Shot | **Overwatch** | the waiting is the card |
| Shade pool | Held for the Knife | **Parry** | the knife is out |
| Shade pool | Covering Shot | **Overwatch** | covering is what Overwatch is |
| Shade pool | Pin the Shadow | **Overwatch** | something through the leg as it steps in |
| Shade pool | Cut and Run | **Sidestep 2** | the run |
| Shade pool | Slip Past | **Sidestep 1** | slipping is stepping |
| Shade pool | Second Knife | **Parry** | there was always a second knife |
| Shade pool | Inside the Guard | **Parry** | inside the guard, blade to blade |
| Shade pool | Mock | **Heckle** | the mockery is the card |
| Shade pool | Vanish | **Sidestep 2** | somewhere the eye slides off |
| Shade pool | Smoke and Go | **Use** | something hits the ground |
| Shade signatures | Point Man | **Sidestep 1** | walking in front, and out of the way |
| Shade signatures | One Opening | **Overwatch** | waiting for the one |
| Shade signatures | Up the Sleeve (was Lift) | **Use** | the sleeve has something in it |
| Shade signatures | Loose and Step | **Sidestep 1** | a square away by the time they look |
| Shade signatures | Set | **Overwatch** | the ground is watched |
| Shade signatures | Double or Nothing | **Heckle** | a gambler's patter |
| Strength pool | Shoulder Check | **Block** | shoulder and shield into them |
| Strength pool | Steady Your Partner | **Bodyguard** | catch your partner |
| Strength pool | Get Them Clear | **Bodyguard** | keep the way open |
| Strength pool | Hammerblow | **Parry** | the haft turns it |
| Strength pool | Put Them Down | **Parry** | weapon in hand |
| Strength pool | Shatter | **Parry** | one heavy blow, either way |
| Strength pool | Sweep the Leg | **Counter** | the sweep meets their arrival |
| Strength pool | Overbear | **Block** | weight behind the shield |
| Strength pool | Two-Hand It | **Counter** | both hands on the haft: a reach weapon's card |
| Strength pool | Follow Through | **Parry** | the steel comes back through |
| Strength pool | The Whole Arc | **Counter** | all the way round, at whoever arrives |
| Strength pool | Off Their Feet | **Block** | the shield into their footing |
| Strength pool | Heave | **Bodyguard** | lift them clear |
| Strength pool | Armoured Advance | **Block** | come on through it |
| Strength pool | Pull Them Down | **Counter** | whoever closes is pulled down |
| Strength pool | Beat the Blade | **Parry** | the card is a parry |
| Strength pool | Roar | **Heckle** | the roar is the card |
| Strength pool | Walk It Off | **Use** | a swallow from the flask |
| Strength pool | Nothing Held Back | **Counter** | everything into whoever comes |
| Strength pool | Call It | **Heckle** | name it out loud |
| Strength signatures | Shoulder to Shoulder | **Bodyguard** | every ally at your elbow |
| Strength signatures | Ranging Shot | **Overwatch** | stand still, the shot spreads |
| Strength signatures | On My Call | **Bodyguard** | you call, you cover |
| Strength signatures | The Lance | **Counter** | a long point and an arrival |
| Strength signatures | Red Mist | **Counter** | stopping is not in it |
| Strength signatures | Play to the Crowd | **Heckle** | the crowd hears it |
| Strength signatures | Get a Grip | **Sidestep 1** | a street fighter's feet; bare hands cannot Parry |
