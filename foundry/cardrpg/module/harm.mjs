import { CARDRPG } from "./config.mjs";
import { hurt } from "./health.mjs";
import { cardName, deckOf, privateDeck } from "./decks/stacks.mjs";
import { harmCardData } from "./decks/carddata.mjs";
import { drawFate } from "./decks/fate.mjs";

let downTrigger;

// Install the gear trigger at startup so the deck layer can resolve harm without importing the action resolver.
export function registerDownTrigger(trigger) {
  downTrigger = trigger;
}

/**
 * Apply post-defense damage. **Five or more Health lost at once is a Wound, whatever it came from**,
 * and every real drop is one.  **[RULED 2026-12-11]** It used to be hits only, with condition
 * ticks, ground, traps and falls wounding only when they dropped you; now one Burning tick of 5,
 * one trap or one fall counts exactly as a blow does. `hit` only names it.
 */
export async function applyHarm(target, amount, { hit = false, injuryMode = 0, update } = {}) {
  const loss = await hurt(target, amount, { update });
  const woundReason = loss.dropped ? DROPPED
    : loss.dealt >= CARDRPG.defaults.woundAt ? (hit ? "a heavy blow" : "five or more at once") : "";
  /* Whether a Wound card actually went in, which a creature with no token of its own refuses. */
  const wounded = woundReason ? !!(await resolveWound(target, { reason: woundReason, injuryMode }))
    : false;
  return { ...loss, woundReason, wounded };
}

export const DROPPED = "dropped to 0";

export async function resolveWound(target, { reason = "", injuryMode = 0 } = {}) {
  if (!target) return false;

  /* What they are carrying that answers going down, first: a trigger meant to fire when you drop
   * has to fire before the Wound and the injury draw, which are what dropping costs. */
  if (reason === DROPPED) await downTrigger?.(target);

  /*
   * **A Wound is a dead card in a hand, so a figure with no hand has nowhere to hold one.**
   * **[FIXED 2026-11-26]**
   *
   * Reported from a table as *Wound cards should only be added to individual decks, all goblins
   * should not be wounded when one dies*, and the rule being asked for is one core-rules decided
   * on 2026-11-07 and spells out twice. Section 3 draws NPC intent **one card per type** --
   * *one for all the goblins* -- so a creature's deck belongs to its species while a Wound
   * belongs to an individual, and Confusion's entry names the consequence in so many words:
   * *a species shares the deck a Wound would have gone in, which is **fatal for a wound** and
   * exactly right for this*. Confusion is the card that corrupts a type's **plan**, because a
   * plan is a thing a species really does share. A Wound is not.
   *
   * **The guard was right and then quietly stopped existing.** It used to be this routine asking
   * for the target's own action discard and stopping if there was none, and the note in
   * core-rules says so approvingly: *the guard in the engine is that fact rather than a check on
   * type*. But the fact it leaned on was an accident -- an NPC had no stacks because nothing had
   * ever built any -- and **[FIXED 2026-11-23]** removed that accident deliberately, giving every
   * creature in the world the five stacks it needs for a saving throw and an injury draw. From
   * that day a dropped goblin put a Wound into the pile its whole kind shuffles back into its
   * intent deck, and one goblin's death was a dead round for every goblin of that kind. The chat
   * line below made it worse than silent: it told the GM the creature *should* take a Wound and
   * to go and wire its stacks up, which is an instruction to cause this.
   *
   * **So the guard now tests something that is true by construction rather than by accident.**
   * A character's `decks` schema declares `actionHand`; an NPC's does not, because an NPC has no
   * hand -- it has an intent pile holding one card for its whole kind. That is not a check on
   * `type` dressed up: it is the reason itself, in the one place the two kinds of figure actually
   * differ. *Can't be played. End of your turn: discard this card* is a sentence about a hand,
   * and every cost a Wound has is paid out of a hand slot and a refill. Where there is no hand
   * there is no cost to pay, only a deck to poison.
   *
   * A solo creature with stacks of its own is refused too, and the Confusion entry is why: *it
   * cannot be used to simply delete a round of a boss's existence*. A dead card in a five-card
   * hand costs a breath; a dead card in an intent deck of ten costs an entire round.
   *
   * **And nothing is said about it**, unlike the no-stack line below. 2026-11-23 added a line
   * because something that should have happened silently did not. Here nothing should happen, so
   * a line would be a rules lecture attached to every goblin death in the campaign.
   */
  /*
   * **And a creature takes one in a deck of its own.**  **[CHANGED 2026-12-01]**
   *
   * Everything above is still true and is no longer the end of it. The argument was never *a
   * creature cannot be wounded*; it was *a species shares the deck a Wound would have gone in*,
   * which is a fact about storage -- and storage is the thing that changed. An ActorDelta can
   * override `system.decks` (measured in the running game, 2026-12-01), so the individual that
   * took the blow can step onto three stacks of its own and hold its own wound. `privateDeck` is
   * that step and this is its first caller, which is the order this project builds in: a helper
   * with no caller is a field nothing reads.
   *
   * **Into the DECK and not the discard, and that is a rule rather than a shortcut.** A
   * character's Wound goes to the discard because a character's action deck launders itself every
   * Catch Breath, so the discard is on a fight's clock. A creature's deck comes back only when it
   * runs out -- `drawIntents` reshuffles then and never otherwise -- so a Wound in a creature's
   * discard would wait out the whole fight behind seven to seventeen unspent cards and cost it
   * nothing. Shuffled into the deck it is what core-rules 8 says a Wound is: a card in the pile
   * you were going to play out of -- and it needs no literal shuffle to be true, because an intent
   * is drawn with `moveRandom`, so where in the deck the card sits has never meant anything.
   *
   * **What it costs is a round, not Health.** The character model counts Wound cards into
   * `wounds` and `afflicted`; the creature model counts nothing out of its stacks, and it should
   * not -- a Wound's price is the dead card, and for a figure whose whole turn is one card the
   * dead card is the whole turn. A seven-card goblin deck feels each wound about one round in
   * seven, which is the same arithmetic a character's hand does and the reason the price did not
   * need inventing.
   *
   * **A creature with no token is still refused**, and `privateDeck` says so out loud rather than
   * silently: a sidebar actor's `decks` are its KIND's, so the only way to wound one would be to
   * wound every goblin in the world. That is the old guard, kept exactly where its argument is
   * still true.
   */
  const holdsAHand = Object.hasOwn(target.system.decks ?? {}, "actionHand");
  const stack = holdsAHand
    ? deckOf(target, "actionDiscard")
    : ((await privateDeck(target)) ? deckOf(target, "action") : null);

  /*
   * **A figure that has a hand and no pile to put a Wound in says so.**  **[FIXED 2026-11-23]**
   *
   * This returned `false` in silence, and silence here is the worst possible answer: the blow
   * landed, the Health went down, and the two rules core-rules 8 hangs off this moment -- the
   * Wound card and, on a drop to 0, the injury draw -- did not happen, with nothing anywhere
   * saying they had not.
   *
   * A line rather than a repair, because repairing it here would be building decks in the middle
   * of resolving a blow. The wiring is fixed where wiring belongs; this is the report that would
   * have made it findable in a minute instead of a week.
   */
  if (holdsAHand && !stack) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: target }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> should take a Wound`
        + `${reason ? ` \u2014 ${reason}` : ""}, and has no discard pile to put one in.</p>`
        + `<p class="cr-note">Their card stacks were never wired up. Re-saving the character, or `
        + `rebuilding world content from the system settings, gives them theirs.</p></div>`
    });
  } else if (stack) {
    await stack.createEmbeddedDocuments("Card", [harmCardData("wound", { source: reason })]);
  }

  /*
   * **And this is the one moment a character can be changed forever.**
   *
   * core-rules 8 gives two reasons for a Wound -- five past armour, and dropping to 0 -- and only
   * the second one is also the moment an injury is drawn for. Every source uses this gate for
   * that draw, and modifiers apply to the draw rather than inflicting an injury directly.
   *
   * That is not a style preference. A card reading *permanently blind the target* would put the
   * most consequential rule in the game in as many places as there are cards, and this project
   * has paid for that shape twice already: the Wound threshold was a constant read in two places,
   * and `wound || taint` was written out three times before the intruder table closed it. The
   * `maiming` keyword is the modifier, and it is disadvantage on this draw and nothing else.
   *
   * **And it is reached whether or not a Wound card landed.**  **[FIXED 2026-11-26]** It used to
   * sit after an early `return false`, which tied the one permanent consequence in the game to a
   * card arriving -- so refusing the Wound above would have taken the injury draw with it, and a
   * dropped goblin would have stopped drawing for the injury a table watched working on
   * 2026-11-23. core-rules 8 gives *drop to 0* as the trigger for both, separately: a figure that
   * has nowhere to hold a dead card still fell over.
   */
  if (reason === DROPPED) await resolveInjury(target, { mode: injuryMode, cause: reason });
  /* True when a Wound card actually landed, which is not the same question as whether the figure
   * was dropped -- see above. No caller reads it today; the honest answer is cheap to keep. */
  return !!stack;
}
/** Which injury categories this character already carries. The cap counts these. */
export function injuryCategoriesTaken(actor) {
  const taken = new Map();
  for (const slate of actor?.items ?? []) {
    if (slate.type !== "injury") continue;
    const key = slate.system.category;
    taken.set(key, (taken.get(key) ?? 0) + 1);
  }
  return taken;
}

/**
 * Is there room for another injury of this category?
 *
 * **The cap is a dial per category and only Maiming is uncapped**, because the cap read absurdly
 * there and nowhere else: one Regrowth regrows an eye and a leg alike, so they are one category,
 * and a cap that follows the ritual was telling a one-eyed character their legs were safe for
 * ever. A Regrowth still lifts **one**, so three maimings is three rituals, which is content
 * rather than a loophole.
 *
 * What keeps that from being a death spiral is *Adapted*, not this.
 */
export function roomForInjury(actor, category) {
  /*
   * **[FIXED 2026-11-13] `?? 1` swallowed the uncap, and the next line could never fire.**
   *
   * It read `CARDRPG.injuryCategories[category]?.cap ?? 1`. **`null ?? 1` is `1`** -- nullish
   * coalescing treats `null` and `undefined` alike -- so the one category deliberately declared
   * uncapped arrived here as a cap of one, `cap === null` tested a value that could not be null,
   * and a second Maiming was refused. The uncap ruled on 2026-11-12 did nothing from the day it
   * was written, and the cap readout in the suite could not see it: that check reads
   * `config.mjs`, where `null` is still sitting correctly in the table.
   *
   * `null` is the table's word for *uncapped* and has to survive the read, so the default for a
   * category nobody declared is applied to the **lookup** and not to the value.
   */
  const declared = CARDRPG.injuryCategories[category];
  const cap = declared ? declared.cap : 1;
  if (cap === null) return true;
  return (injuryCategoriesTaken(actor).get(category) ?? 0) < cap;
}

/**
 * The categories still open to this character.
 *
 * **One injury per category, which is a cap on four rather than on nothing.** ideas.md's worry
 * about this list was that injuries stack into a death spiral, and a cap of one per category
 * answers it with the categories that already had to exist: four liftable kinds plus an
 * obligation is five slates at the very worst, and realistically four, because nobody takes on
 * an obligation by falling over.
 *
 * It also gives a category a second job. Naming a ritual was the first, and a value that does
 * only one thing is the kind this project keeps finding in dropdowns.
 */
export function openInjuryCategories(actor) {
  return Object.keys(CARDRPG.injuryCategories).filter(k => roomForInjury(actor, k));
}

/**
 * **The injury draw: the one place a character becomes permanently different.**
 *
 * ideas.md wrote this rule before anything could run it: *when you fall Unconscious, draw a fate
 * card -- a Miss is a permanent injury, a -2 or -1 is a lasting one that heals after days of
 * rest, anything else is only the normal Wound.* Every piece of it already existed. The draw is
 * `drawFate`, the three outcomes are a fate card's own faces, and *how long* is one number on
 * the slate rather than a second kind of thing.
 *
 * **`mode` is where every modifier lands**, and it is the existing advantage dial rather than a
 * new one: `maiming` draws two and keeps the worse, a Healer's Kit in reach draws two and keeps
 * the better, and the two cancel without a rule saying they do. A keyword that wanted to inflict
 * an injury directly would have needed a vocabulary of its own; a keyword that bends this draw
 * needs a number between -1 and 1.
 *
 * **It reports rather than decides which injury.** Which one you take is *"chosen by the GM to
 * fit what hit you"*, and that is fiction -- an axe takes a hand and a horror takes your nerve.
 * So this draws, says how bad it is, lists the categories still open, and stops. `applyInjury`
 * is the other half, and it is a separate call because a human makes the choice in between.
 */
export async function resolveInjury(target, { mode = 0, cause = "" } = {}) {
  if (!target) return null;
  /*
   * **No fate deck, and that is now said out loud.**  **[FIXED 2026-11-23]**
   *
   * Ask the data and not the type -- that part was always right, and it is what lets a goblin take
   * an injury on the same terms a hero does. What was wrong is what happened on the `no`: the one
   * draw in the game that can change a creature for ever was skipped without a word.
   *
   * This is the half of *post saves from npc to the chat* that is not about wiring. A creature
   * this happens to is a creature nothing will draw for, so the line names the cause rather than
   * the symptom.
   */
  if (!deckOf(target, "fate")) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: target }),
      content: `<div class="cardrpg"><p><strong>${target.name}</strong> fell, and has no fate deck `
        + `to draw an injury from.</p><p class="cr-note">The GM reads it. Its card stacks were `
        + `never wired up. Re-saving the creature, or rebuilding world content from the system `
        + `settings, gives it them.</p></div>`
    });
    return null;
  }

  const fate = await drawFate(target, 0, mode, { why: "injury draw" });
  const card = fate.used;
  if (!card) return null;

  const permanent = card.system.special === "miss";
  /*
   * -2 and -1 are the lasting band, tested on the **value** rather than the rank.
   *
   * That is what settles the Wild, which is the one face this rule had no answer for: a Wild has
   * no value and a rank of 0, so it falls through to **no injury at all**. Right, and for the
   * reason a Wild exists -- it is the card whose result is a question for the table (`drawFate`
   * announces it wherever it is drawn), and the one draw in the game that must not become a
   * question is the one that changes a character for ever.
   */
  /*
   * **[FIXED 2026-12-05] And a softened card is not in the lasting band either.**
   *
   * This reads the **value** rather than the rank, so it is the fourth reader of a fate card's
   * worth and the only one that is not arithmetic: *a -2 or a -1 is a lasting injury.* If a feature
   * says your -2 reads as ±0 then it reads as ±0 here too, and *anything else is only the normal
   * Wound* -- which is the plain text of both rules put together rather than a new one.
   *
   * It is also the consequence the **measurement does not cover**: analysis-2026-12-05 priced the
   * swap in win rate, and a fight ends before an injury is drawn. Fewer lasting injuries is worth
   * something this project has not put a number on.
   */
  const lasting = !permanent && !fate.softened && (card.system.value ?? 0) <= -1;
  const open = openInjuryCategories(target);
  const healsIn = permanent
    ? CARDRPG.injuryHealsIn.permanent
    : CARDRPG.injuryHealsIn.lasting;

  const face = cardName(card);
  let line;
  if (permanent) {
    line = `<strong>${face}</strong> &mdash; a <strong>permanent injury</strong>.`;
  } else if (lasting) {
    line = `<strong>${face}</strong> &mdash; a <strong>lasting injury</strong>, healed by `;
    line += `${CARDRPG.injuryHealsIn.lasting} days of rest.`;
  } else {
    line = `<strong>${face}</strong> &mdash; no injury. The Wound is all of it.`;
  }
  const names = open.map(k => game.i18n.localize(CARDRPG.injuryCategories[k].label));
  const left = names.length ? names.join(", ") : "<em>nothing &mdash; every category is taken</em>";
  const room = permanent || lasting ? `<p>Still open: ${left}.</p>` : "";
  const how = mode === 0 ? "" : mode > 0 ? " (advantage)" : " (maiming: two, worse)";

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: target }),
    content: `<div class="cardrpg"><p><strong>${target.name}</strong> fell. `
      + `Injury draw${how}: ${line}</p>${room}</div>`
  });

  return { permanent, lasting, healsIn: permanent || lasting ? healsIn : null, open, cause, face };
}

