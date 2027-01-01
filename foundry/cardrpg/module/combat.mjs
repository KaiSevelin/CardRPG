import { tickDraughts } from "./conditions.mjs";
/**
 * Combat: individual initiative, intent cards, and condition ticking.
 *
 * Three rules shape this and none of them are Foundry's defaults:
 *
 *  - Initiative is **drawn, not rolled**, once per fight, from each combatant's own fate deck, and
 *    ties are redrawn until the order settles (core-rules 3).
 *  - One card is drawn per NPC **type** per round, face down, and every NPC of that type acts on it
 *    at its own place in the order. So the draw and the acting are separate steps.
 *  - A condition's duration ticks at the **end** of its **creator's** turn, not the victim's, so
 *    `duration: 1` lasts through the creator's next turn and the creature that spent a turn
 *    setting something up is the one who gets to use it.
 */

import { CARDRPG } from "./config.mjs";
import {
  deckOf, drawFate, moveTop, orderDeck, move, normalizeDeck, allStacks, available, refill, handShort,
  /* A creature's intent can be a dead card, and the reveal is where the table learns it. */
  isDeadCard, intruderLine, afterDrawing, removeCard
} from "./decks.mjs";
/* `applyRage` because a Rage card is a Strike and the deck layer does not resolve Strikes: the
 * turn-start deal needs the same handler the deck button has always passed. */
import {
  resolveDue, clearDue, applyRage, imposeAuras, conditionSway, resolveTaint,
  blockAtOwnTurn, blockGivenEnds, whoseBlock, endAirBetween
} from "./resolve.mjs";
import { collectPact } from "./pacts.mjs";
import { applyHarm } from "./harm.mjs";
import { DYING_FLAG, STANDING_FLAG, drawForDying, dyingState, recoverStabilized, stabilize, standingAtZero } from "./dying.mjs";
import { runMoment } from "./triggers.mjs";
import { endDraughts } from "./draughts.mjs";
import { endRepeats, runRepeats } from "./repeats.mjs";
import { noteOwnTurn } from "./moved.mjs";
import { growRoots, repairAfterFight, roundStartTactics, houseDoors } from "./tactic-board.mjs";
import { hasRule, ruleName, firstRoundOrder } from "./tactic-rules.mjs";
import { opposed, sideOf } from "./sides.mjs";
import { surpriseOrder } from "./surprise.mjs";
import { layThread, drawThreaded } from "./thread.mjs";
import { rechargeTriggers } from "./charges.mjs";
import { squaresBetween } from "./board.mjs";
import { inUseItem } from "./once.mjs";
import { loadEverything, returnToQuiver, usableEquipment } from "./equipment.mjs";
import { expireGround, clearGround, groundFor, imposeGround } from "./ground.mjs";
import { finishSceneUseRunner, sceneUseTurn } from "./scene-use.mjs";
import { checkMorale, commanderOrders, flee, fleeing } from "./creature-tactics.mjs";
import { aimByPriority } from "./priority.mjs";

/* -------------------------------------------- */
/*  Initiative                                  */
/* -------------------------------------------- */

export class CardRPGCombat extends Combat {

  /**
   * Draw initiative instead of rolling it.
   *
   * Everyone draws one fate card; highest acts first. Everyone still tied draws again, and only
   * they draw, so a redraw orders the tied pair without moving them past anyone else. The nested
   * draws become a sort key, which is what makes that work.
   */
  async rollInitiative(ids, options = {}) {
    ids = typeof ids === "string" ? [ids] : ids;
    const combatants = ids.map(id => this.combatants.get(id)).filter(c => c?.actor);
    if (!combatants.length) return this;

    const keys = new Map(combatants.map(c => [c.id, []]));
    let tied = [combatants];
    let depth = 0;

    while (tied.length && depth < 10) {
      const next = [];
      for (const group of tied) {
        for (const combatant of group) {
          keys.get(combatant.id).push(await this.#drawInitiative(combatant));
        }
        // Re-group whoever still matches on the latest draw.
        const buckets = new Map();
        for (const combatant of group) {
          const value = keys.get(combatant.id).at(-1);
          if (!buckets.has(value)) buckets.set(value, []);
          buckets.get(value).push(combatant);
        }
        for (const bucket of buckets.values()) if (bucket.length > 1) next.push(bucket);
      }
      tied = next;
      depth++;
    }

    // Lexicographic on the nested draws, mapped into a single descending number for Foundry.
    const sorted = [...combatants].sort((a, b) => {
      const ka = keys.get(a.id), kb = keys.get(b.id);
      for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
        const diff = (kb[i] ?? -999) - (ka[i] ?? -999);
        if (diff) return diff;
      }
      return 0;
    });

    /*
     * **[RULED 2026-12-31] Furthest Forward: a Scout acts before every enemy in round one.** The
     * drawn order is kept on each combatant and put back when round one ends (`nextRound`), so
     * only the first round changes, and only for a Scout who drew behind an enemy.
     */
    const { first, ambush, moved } = await this.#layFirstRound(sorted);
    const order = sorted.map((c, i) => `${i + 1}. ${c.name} (${keys.get(c.id).join("/")})`);
    await ChatMessage.create({
      content: `<p><strong>Initiative</strong>, drawn from fate:</p><p>${order.join("<br>")}</p>`
        + this.#firstRoundLines(sorted, first, ambush, moved)
    });

    return this;
  }

  /**
   * **Round one's order, out of the drawn one.**  Furthest Forward puts a Scout before every enemy;
   * **[BUILT 2026-12-31]** a surprise (`flags.cardrpg.surprise`, the side that caught the other)
   * lays the surprise round instead -- Scouts first, the surprising side, anyone who cannot be
   * surprised, and the caught last, marked so they neither act nor react (surprise.mjs). The drawn
   * order is kept on each combatant and put back when round one ends (`nextRound`).
   */
  async #layFirstRound(sorted) {
    const side = c => c.token ?? c.actor;
    const surprise = this.round <= 1 ? this.getFlag("cardrpg", "surprise") : null;
    const ambush = surprise ? surpriseOrder(sorted, { leads: c => hasRule(c.actor, "furthestForward"),
      surprising: c => sideOf(side(c)) === surprise, watchful: c => neverSurprised(c.actor) }) : null;
    const first = ambush ? ambush.order : this.round <= 1
      ? firstRoundOrder(sorted, { leads: c => hasRule(c.actor, "furthestForward"), opposes: (a, b) => opposed(side(a), side(b)) })
      : sorted;
    const moved = first.some((c, i) => c !== sorted[i]);
    const updates = first.map((combatant, index) => ({
      _id: combatant.id,
      initiative: first.length - index,
      ...(moved ? { "flags.cardrpg.drawnInitiative": sorted.length - sorted.indexOf(combatant) } : {}),
      "flags.cardrpg.caught": ambush?.caught.has(combatant) ? true : null
    }));
    await this.updateEmbeddedDocuments("Combatant", updates);
    return { first, ambush, moved };
  }

  #firstRoundLines(sorted, first, ambush, moved) {
    if (ambush) {
      const who = this.getFlag("cardrpg", "surprise") === "party" ? "The party has" : "Their enemies have";
      const caught = [...ambush.caught].map(c => c.name);
      return `<p><strong>Surprise round.</strong> ${who} caught the other side. `
        + (caught.length ? `${caught.join(", ")} ${caught.length === 1 ? "is" : "are"} caught: no turn and no `
          + "reaction this round.</p>" : "Nobody is caught.</p>")
        + first.filter(c => hasRule(c.actor, "furthestForward")).map(c => `<p><strong>${c.name}</strong> acts `
          + `first in the surprise round (<em>${ruleName("furthestForward")}</em>).</p>`).join("")
        + `<p class="cr-note">The drawn order holds from the second round.</p>`;
    }
    const ahead = first.filter((c, i) => sorted.indexOf(c) > i && hasRule(c.actor, "furthestForward"));
    return ahead.map(c => `<p><strong>${c.name}</strong> acts before every enemy in the first round `
        + `(<em>${ruleName("furthestForward")}</em>).</p>`).join("")
      + `<p class="cr-note">Order holds for the whole fight${moved ? ", from the second round" : ""}.</p>`;
  }

  /**
   * **The GM's call: which side caught the other** -- "party", "foe" or null for no surprise.
   * **[BUILT 2026-12-31]** Made before the fight starts; an order already drawn is laid again.
   */
  async setSurprise(side = null) {
    if (this.started) return this;
    await this.setFlag("cardrpg", "surprise", side || null);
    const drawnOf = c => c.getFlag("cardrpg", "drawnInitiative") ?? c.initiative;
    const sorted = this.combatants.contents.filter(c => Number.isFinite(c.initiative))
      .sort((a, b) => drawnOf(b) - drawnOf(a));
    if (!sorted.length) return this;
    const { first, ambush, moved } = await this.#layFirstRound(sorted);
    await ChatMessage.create({ content: this.#firstRoundLines(sorted, first, ambush, moved) });
    return this;
  }

  /** A caught figure has no turn in the surprise round: the round ends where the caught begin. */
  async nextTurn() {
    const next = this.turns?.[(this.turn ?? -1) + 1];
    if (this.round === 1 && next?.getFlag("cardrpg", "caught")) return this.nextRound();
    return super.nextTurn();
  }

  /**
   * Round one is over: a Scout who went first under *Furthest Forward* takes the place they drew.
   * Put back before the round advances, so the second round opens on the drawn order.
   */
  async nextRound() {
    if (this.round === 1) {
      /* And nobody is caught any more: the surprise round is over. */
      const drawn = c => c.getFlag("cardrpg", "drawnInitiative");
      const back = this.combatants.contents
        .filter(c => Number.isFinite(drawn(c)) || c.getFlag("cardrpg", "caught"))
        .map(c => ({ _id: c.id, ...(Number.isFinite(drawn(c)) ? { initiative: drawn(c) } : {}),
          "flags.cardrpg.drawnInitiative": null, "flags.cardrpg.caught": null }));
      if (back.length) await this.updateEmbeddedDocuments("Combatant", back);
    }
    return super.nextRound();
  }

  /** One fate draw, as a rank. Alert and Ambusher draw with advantage. */
  async #drawInitiative(combatant) {
    const actor = combatant.actor;
    const deck = deckOf(actor, "fate");
    if (!deck) return 0;

    await normalizeDeck(deck, allStacks(actor));
    const sway = conditionSway(actor);
    /* [RULED 2026-12-29] Read off the `initiative` field, never off the slate's wording. */
    const features = actor.items.filter(i => i.type === "feature" && i.system.initiative);
    const advantage = sway.advantage || actor.system.tactics?.includes("ambusher")
      || features.some(i => i.system.initiative === "advantage");
    const disadvantage = sway.disadvantage
      || features.some(i => i.system.initiative === "disadvantage");
    const mode = Number(!!advantage) - Number(disadvantage);
    const { rank } = await drawFate(actor, 0, mode, { why: "initiative", reveal: false });
    return rank;
  }
}

/**
 * **Who cannot be surprised.**  **[BUILT 2026-12-31]** *Already Seen*, the Helm of the Watchful
 * worn, or a feature that says so (the Graven Eye). Such a figure acts in the surprise round even
 * when its side was caught, after the surprising side.
 */
export function neverSurprised(actor) {
  if (!actor) return false;
  if (hasRule(actor, "alreadySeen") || inUseItem(actor, "Helm of the Watchful")) return true;
  /* [RULED 2026-12-29] The `neverSurprised` field, never the slate's wording. */
  return (actor.items?.contents ?? [...(actor.items ?? [])]).some(i => i.type === "feature"
    && i.system?.neverSurprised);
}

/* -------------------------------------------- */
/*  Rounds                                      */
/* -------------------------------------------- */

/**
 * Start of a round: refill every character's hand, then draw one intent card per NPC type.
 *
 * **The refill is core-rules 3 step 1, and it was never built.**  **[FIXED 2026-11-22]** The
 * round is written as *refill, intent, turns*, and this function did the second and third of
 * those. Drawing was left to a button in the HUD corner, under an argument that said *drawing is
 * the player's own act, because playing a card is what spends the clock and watching your own
 * stamina fall is the point.* That argument is about **playing** cards and was applied to
 * **drawing** them. The deck cycles for free (core-rules 8), so a refill costs nothing, decides
 * nothing, and the click bought the player no choice -- only a fight that began with five empty
 * hands and a rule nobody could find.
 *
 * It matters most in round 1, and that is the case a turn-start refill alone does not cover:
 * **you can react before your first turn**, so a character fourth in the order with no cards is a
 * character who cannot defend themselves for three turns of somebody else's.
 *
 * The acting character is topped up again at the start of their own turn, by `dealTurnHand`; see
 * the note there for what that second fill is for.
 *
 * **[2026-11-12] The draw pile is no longer the clock**, and this comment used to say it was. The
 * deck cycles for free while stamina lasts, so an empty draw pile means only that the discard is
 * about to become one. `system.stamina` is the clock, which is why the HUD shows it.
 *
 * The intent card is drawn face down. Once the first NPC of a type acts it is public knowledge
 * anyway, so it flips automatically -- which is exactly what makes Foresee worth something only
 * when the enemy acts late in the order.
 */
export async function onRoundStart(combat, updateData = null) {
  /* [FIXED 2026-12-27] The active GM only, as `onTurnStart` is: with two GMs connected each one
   * expired the ground, drew the intents and laid the thread, and the round started twice. */
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;

  /*
   * **Ground that has run out goes before anything else happens in the round.**
   *
   * Compared rather than counted: a zone stores the round it lasts THROUGH, so nothing has to tick
   * it and nothing can forget to -- which is the failure the turn marker above was. A zone with no
   * round at all is *all fight*, and what takes those is the fight ending.
   */
  await expireGround(combat.scene ?? canvas?.scene, combat.round ?? 0);

  /* What Is Left runs out with the round it was bought in (dying.mjs): down, and dying, now. The
   * round that is starting, from the update: this hook fires before the combat document has it. */
  const roundStarting = updateData?.round ?? combat.round;
  for (const combatant of combat.combatants) await whatIsLeftRunsOut(combatant.actor, { round: roundStarting });
  /* [BUILT 2026-12-30] Roots: a square held through the round that ended takes root. */
  await growRoots(combat, roundStarting);

  /* Step 1, for everyone, before the monsters decide anything. The key is the turn that is
   * STARTING, which is also the key the acting figure's own refill will compare against, so the
   * first combatant is not dealt to twice. */
  const starting = turnOf(combat, updateData);
  const at = turnKey(starting.round, starting.index);
  for (const combatant of combat.combatants) {
    if (combatant.actor?.type === "character" && !dyingState(combatant.actor)) await dealTurnHand(combatant.actor, at);
  }

  const lines = [];
  /* [BUILT 2026-12-27] The Whole Thread: the order is fixed before the first card is drawn. */
  /* `roundStarting`, not `combat.round`: at `combatStart` the document has not reached round 1 yet. */
  if (roundStarting === 1) await layThread(combat, deckOf);
  const intents = await drawIntents(combat);
  for (const [kind] of intents) lines.push(`${kind} intent drawn, face down`);
  if (roundStarting === 1) await spyglassForesee(combat);

  if (lines.length) {
    await ChatMessage.create({
      content: `<p><strong>Round ${combat.round}</strong></p><p>${lines.join("<br>")}</p>`,
      whisper: ChatMessage.getWhisperRecipients("GM")
    });
  }

  /* [BUILT 2026-12-31] The Tide Comes In, The Call and Already Seen ask their holders. Queued, not
   * awaited: a question waits on a player, and the round does not (tactic-board.mjs). */
  roundStartTactics(combat, roundStarting);
}

/**
 * **The Cracked Spyglass.**  **[RULED 2026-12-27]** At the start of a fight its bearer sees the
 * first round's intent card of the enemy type nearest them -- nearest, so nobody has to be asked
 * in the middle of the GM's round. Whispered to the GM and the bearer's owners, as Foresee is.
 */
async function spyglassForesee(combat) {
  const npcs = combat.combatants.contents.map(c => c.actor).filter(a => a?.type === "npc");
  if (!npcs.length) return;
  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (actor?.type !== "character" || !inUseItem(actor, "Cracked Spyglass")) continue;
    const near = npcs.map(n => ({ n, d: squaresBetween(actor.getActiveTokens?.()[0] ?? actor, n.getActiveTokens?.()[0] ?? n) }))
      .sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity))[0].n;
    const card = deckOf(near, "intent")?.cards.contents[0];
    if (!card) continue;
    const owners = game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER")).map(u => u.id);
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id).concat(owners),
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> sees through the Cracked `
        + `Spyglass what <strong>${near.system.kind || near.name}</strong> mean to do: `
        + `${card.faces?.[0]?.name ?? card.name}</p></div>`
    });
  }
}

/**
 * One card per NPC type, not per NPC. Five goblins share one draw, which is why the deck and the
 * intent pile belong to the type and the actors only reference them.
 */
export async function drawIntentCard(actor, deck, intent) {
  const discard=deckOf(actor,"actionDiscard");
  const resolved=new Set();
  while (true) {
    if (!available(deck).length && discard) {
      const ids=discard.cards.filter(c=>!resolved.has(c.id)).map(c=>c.id);
      if (!ids.length) return null;
      await move(discard,deck,ids);
      await deck.shuffle({chatNotification:false});
    }
    const threaded=await drawThreaded(deck,intent);
    if (!threaded) await orderDeck(deck);
    const [card]=threaded ? [threaded] : await moveTop(deck,intent,1);
    if (card?.type!=="taint") return card;
    resolved.add(card.id);
    await (await import("./decks/play.mjs")).applyTaint(actor,card);
    await move(intent,discard,[card.id]);
  }
}

export async function drawIntents(combat) {
  /*
   * **One intent card per DECK, which is one per type for as long as a type shares a deck.**
   * **[CHANGED 2026-12-01]**
   *
   * This grouped by `kind` and drew into the first actor of each. That was the rule as written --
   * core-rules 3, *one card per type* -- but it was the rule stated twice: `deckOf` reads
   * `system.decks.intent`, which is an **id**, and NPC tokens are `actorLink: false`, so every
   * goblin token inherits the one id and shares the one deck. Grouping by kind was a second way of
   * saying what the ids already said.
   *
   * Grouping by the **deck** says it once, and says it in the place where it is true. Nothing moves
   * today: every creature of a kind shares an id, so the groups are identical. What it buys is the
   * door -- a creature can be given a deck of its own (an ActorDelta can override that id, measured
   * in the running game on 2026-12-01), and it then draws its own card without this routine or the
   * rule needing a second clause for it.
   *
   * **Forestall keeps the design it was given.** Its own note says it is *the first enemy-facing
   * effect in the game worth more against a swarm than against a boss*, which turns on eight
   * goblins sharing one card -- and eight goblins on one deck still do. A creature that has stepped
   * onto its own deck has stepped out of the pack's plan, which is what a curse or a wound means.
   *
   * **The three stacks move together or not at all.** A private intent fed from a shared action
   * deck would have two groups drawing from one pile, so whatever makes a deck private must make
   * the action deck, its discard and the intent private at once. Grouping on the intent id is a
   * faithful proxy for that and the pin below says so.
   */
  const byDeck = new Map();
  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (!actor || actor.type !== "npc") continue;
    const id = actor.system.decks?.intent;
    if (!id || byDeck.has(id)) continue;
    byDeck.set(id, actor);
  }

  const drawn = [];
  for (const actor of byDeck.values()) {
    const own = actor.system.kind || actor.name;
    /*
     * **A creature on a deck of its own reads as itself rather than as its kind.**
     * **[FIXED 2026-12-01]**
     *
     * Written this morning as *reach for the name when the kind cannot tell two decks apart*, and
     * that **does not tell them apart**: a creature's `kind` is `goblin` and its name is `Goblin`,
     * and every token of it carries the same name, so two decks of one kind both reported
     * `goblin (Goblin)`. Two identical lines, which is what the clause was written to prevent.
     *
     * What the GM actually needs from this line is not which goblin -- that is a question for its
     * tray, which shows its own card -- but **that one of them has stopped following the pack's
     * plan**, which is exactly what a deck of its own means. So the line says that, and says it by
     * asking the only question with an answer: does this deck differ from the one the creature
     * everything was copied from still reads? A number invented here would appear nowhere else in
     * the game, and Foundry does not make token names unique for us.
     */
    const base = actor.isToken ? actor.token?.baseActor ?? null : null;
    const alone = !!base && base.system.decks?.intent !== actor.system.decks?.intent;
    const kind = alone ? `${own} (${actor.name}, on a deck of its own)` : own;
    const deck = deckOf(actor, "action");
    const intent = deckOf(actor, "intent");
    const discard = deckOf(actor, "actionDiscard");
    if (!deck || !intent) continue;

    // Last round's intent is spent before this round's is drawn.
    /* A card whose rule is to leave once drawn -- a Confusion (core-rules 8) -- leaves the game
     * here instead of going round again. */
    for (const card of intent.cards.filter(c => afterDrawing(c) === "gone")) {
      await removeCard(actor, card);
    }
    if (intent.cards.size && discard) {
      await move(intent, discard, intent.cards.map(c => c.id));
    }
    // NPC decks reshuffle when they run out; NPCs don't get exhausted.
    if (!available(deck).length && discard?.cards.size) {
      await move(discard, deck, discard.cards.map(c => c.id));
      await deck.shuffle({ chatNotification: false });
    }

    await normalizeDeck(deck, allStacks(actor));
    const card = await drawIntentCard(actor,deck,intent);
    if (card) {
      await card.update({ face: null });   // face down until the first of its type acts
      await intent.setFlag("cardrpg", "revealed", false);
      drawn.push([kind, card]);
    }
  }
  return drawn;
}

/** Flip a deck's intent card. Called automatically when the first NPC sharing it acts. */
export async function revealIntent(actor) {
  const intent = deckOf(actor, "intent");
  if (!intent || intent.getFlag("cardrpg", "revealed")) return null;

  const card = intent.cards.contents[0];
  if (!card) return null;

  await card.update({ face: 0 });
  await intent.setFlag("cardrpg", "revealed", true);
  /*
   * **A dead card is read out as what it does, not as a plan.**  **[BUILT 2026-12-01]**
   *
   * `<strong>Goblin</strong> intent revealed: <em>Wound</em>` is a line that tells a table the
   * name of a card and nothing about the round. A creature holds no hand, so a Wound that comes
   * round as its intent is the whole of its turn gone -- which is the one thing everybody at the
   * table needs to hear, and the only place they can hear it: `refusesAction` warns the GM who
   * clicked, and a player never clicks anything on a goblin.
   *
   * This is also the moment it is heard. `onTurnStart` reveals an NPC's intent on its own turn,
   * so the line lands when the creature would have acted rather than when something was tried.
   */
  const who = actor.system.kind || actor.name;
  const content = isDeadCard(card)
    ? `<div class="cardrpg"><p><strong>${who}</strong> drew <em>${card.name}</em> as its intent: `
      + "it holds no hand, so it does nothing this round.</p>"
      + `<p class="cr-note">${intruderLine(card)}</p></div>`
    : `<p><strong>${who}</strong> intent revealed: <em>${card.name}</em></p>`;
  await ChatMessage.create({ content });
  return card;
}

/* -------------------------------------------- */
/*  Turns                                       */
/* -------------------------------------------- */

/**
 * Start of a turn, for the combatant whose turn it is:
 *
 *  - Block clears, because a Defend primary holds only until the start of your next turn.
 *  - Conditions created by the combatant whose turn just **ended** tick down. That is the unusual
 *    part, and it is unusual twice over: a condition ticks on its CREATOR's clock rather than its
 *    victim's, and it ticks at the END of that turn rather than the start.
 *  - Numeric recharges count down, on the acting combatant's own turn.
 *  - An NPC reveals its type's intent card, since the moment it acts the card is public anyway.
 *
 * **Why the end and not the start.** `duration: 1` used to mean *through the turn after this one*,
 * which expired before the creator could act on it: a brute set a target Exposed and the Exposed
 * was gone by the time the brute swung again, so the setup could only ever be collected by
 * somebody else. Of the 24 creatures with `brute`, two run in packs -- the card's working audience
 * was two creatures, and the comment on it claimed the opposite. `duration: 1` now means *through
 * my next turn*: it starts when the creator's turn ends and stops when their next one does, and
 * the creature that spent a turn setting something up is the one who gets to use it.
 */
/**
 * **Whose turn a combat hook is announcing.** One answer, in one place.
 *
 * **[FOUND 2026-11-16] Foundry's turn hooks lie about the turn.** Inside `combatTurn`,
 * `combat.turn` and `combat.combatant` are still the turn that just **ended** -- the hook runs
 * from `_onUpdate` and the turn that is starting arrives in `updateData`. Measured in a browser
 * rather than argued:
 *
 *     combat.turn=0   updateData.turn=1   combatant=Starter Warrior   turnDoneBefore=1:0
 *
 * This project got that wrong twice, independently, which is why the answer is a function and not
 * a line of code in each caller:
 *
 * - `CardRPGTray.autoOpen` moved a GM's HUD to the acting combatant and moved it one turn late,
 *   for ever. A table reported it as *there is no way to attack as a goblin*.
 * - `onTurnStart` built its once-per-turn marker as `round:turn` from the stale turn, got a marker
 *   it had already written, and **returned without doing anything at all**. So on most turns Block
 *   was never cleared, recharges never ticked, an NPC never revealed its intent, conditions never
 *   expired, and **Burning and Poisoned never took a point of Health from anybody.**
 *
 * The second of those is the whole of core-rules 7's timed damage, silently absent, with every
 * one of its own unit checks passing -- because every one of them asked the function, and the
 * function was never reached.
 *
 * **It can be overridden.** `cardrpgTurnOf` is called with the answer before it is returned, so a
 * module that reorders initiative, runs two creatures on one turn, or hands a turn to something
 * that is not a combatant can write its own answer in rather than monkey-patching the callers.
 * The seam is here and not in each caller for the same reason the answer is.
 *
 * @param {Combat} combat
 * @param {object|null} updateData the hook's second argument, when there is one
 * @returns {{index: number|null, round: number|null, combatant: object|null, actor: object|null}}
 */
export function turnOf(combat, updateData = null) {
  const empty = { index: null, round: null, combatant: null, actor: null };
  if (!combat) return empty;
  /*
   * The update wins where it has an answer, and only where it has one: `ready` and `canvasReady`
   * have no update to offer and nothing is mid-change when they run, so the combat is right for
   * them -- which is exactly the case a fix written as *always use updateData* would break.
   */
  const index = Number.isInteger(updateData?.turn) ? updateData.turn : combat.turn;
  const round = Number.isInteger(updateData?.round) ? updateData.round : combat.round;
  const combatant = (Number.isInteger(index) ? combat.turns?.[index] : null)
    ?? combat.combatant ?? null;
  const answer = {
    index: Number.isInteger(index) ? index : null,
    round: Number.isInteger(round) ? round : null,
    combatant,
    actor: combatant?.actor ?? null
  };
  Hooks.callAll("cardrpgTurnOf", combat, updateData, answer);
  return answer;
}

/**
 * **The key a once-per-turn marker is written under.**  **[BUILT 2026-11-22]**
 *
 * `onTurnStart` has written `round:turn` into a combat flag since the day it learned to run once
 * per turn, and the tray has spelled the same string for the action deck's *already dealt this
 * turn*. While nothing compared the two, two spellings cost nothing. **They are compared now**:
 * the turn deals the hand, and the deck corner greys itself out by reading the marker the deal
 * wrote. Two files agreeing on a format by coincidence is the defect this project has a dozen
 * notes about, so the format is a function.
 *
 * It takes the round and the index rather than the combat, because the one caller that matters
 * most cannot use the combat: inside a turn hook, `combat.turn` is still the turn that ENDED
 * (see `turnOf`), and a key built from it would mark the wrong turn for ever.
 */
export function turnKey(round, index) {
  return round === null || round === undefined ? "no-combat" : `${round}:${index}`;
}

const startingTurns = new Set();

export async function onTurnStart(combat, updateData = null) {
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
  const { actor, combatant, index, round } = turnOf(combat, updateData);
  if (!actor) return;
  const token = combatant?.token;
  const runnerTurn = sceneUseTurn(token, combat, round, index);
  const startingSquare = runnerTurn ? { x: token.x, y: token.y } : null;

  /*
   * **Once per turn, whichever hook announced it.**
   *
   * Foundry fires `combatRound` for a round advance and `combatTurn` for a step inside one, and
   * for a long time only the second of those did this work -- so the **first combatant of every
   * round after the first** never had their Block cleared, never ticked a recharge, and never had
   * their conditions ticked. A condition created by whoever leads the order could not expire. Both
   * hooks call this now, and this marker is what makes that safe: if a build ever fires both for
   * one transition, the second call does nothing rather than ticking everything twice.
   */
  const at = turnKey(round, index);
  const key = `${combat.id}:${at}`;
  if (startingTurns.has(key) || combat.getFlag("cardrpg", "turnDone") === at) return;
  startingTurns.add(key);
  try {
    await combat.setFlag("cardrpg", "turnDone", at);
  } finally {
    startingTurns.delete(key);
  }
  await expireGround(combat.scene ?? canvas?.scene, round, { combatId: combat.id, combatantId: combatant.id, index });
  /* [BUILT 2026-12-30] Their own turn begins: The Still Point's clock restarts. */
  await noteOwnTurn(actor);

  /* [RULED 2026-12-27] Their own Block goes; Block an ally gave them waits for that ally's turn. */
  await actor.update(blockAtOwnTurn(actor));
  /* And the Block this figure gave others lasted until now, the start of the giver's turn. */
  const giver = whoseBlock(actor);
  for (const other of combat.combatants ?? []) {
    const holder = other.actor;
    if (!holder || holder === actor) continue;
    const ends = blockGivenEnds(holder, giver);
    if (Object.keys(ends).length) await holder.update(ends);
  }
  /* [BUILT 2026-12-31] And the free reaction The Air Between gave lasted until now, too. */
  await endAirBetween(combat, actor);

  /* The turn that just finished is the clock that just ran, so the tick belongs to that actor and
   * not to the one about to play. On the first turn of a fight there is nothing behind us. */
  const ended = turnJustEnded(combat, index, round);
  if (ended?.actor) await tickConditionsCreatedBy(combat, ended.actor, ended.round);
  if (ended?.actor) await dropKeptCard(combat, ended.actor);
  await tickRecharges(actor);
  /* And anything this figure booked for a later turn, on the same beat as everything else that
   * waits: one of their turns has started, so one comes off the count. See `bookDelayed`. */
  await resolveDue(actor);

  if (dyingState(actor) === "dying") await drawForDying(actor);
  if (dyingState(actor) === "dead") return;
  if (actor.type === "npc") await revealIntent(actor);
  /* And a character's hand comes up to size, because every turn starts that way. */
  else if (!dyingState(actor)) await dealTurnHand(actor, at);

  /* Renew ground and auras in that order before either condition is used this turn. */
  await imposeGround(actor);
  await imposeAuras(actor);

  /* And whatever this figure is carrying that answers the start of a turn. After the ground and
   * the auras, because those two are where it is standing and a trigger is what it owns -- so a
   * ring that heals you reads the Health the zone has already taken. */
  if (!dyingState(actor)) await runMoment(actor, "turnStart");
  /* And a spell still working for the fight, after the same ground and auras. */
  if (!dyingState(actor)) await runRepeats(actor, combat);

  /*
   * Conditions that bite at the start of your turn -- Burning and Poisoned -- each for their own
   * value, defaulting to 1 when nothing printed one (core-rules 7). They meet neither armour nor
   * Block, which is why their bands are tight, and they add: a man on fire and poisoned takes both.
   *
   * Driven off the `damagePerTurn` flag rather than by key, so a third one needs no code here.
   *
   * **And the ground underfoot, which bites at the same moment and for the same reasons.**
   * [2026-11-16] *The Sphere Entire* is *difficult ground, cover, and 2 damage at the start of
   * your turn*, and that last clause is this. It ADDS to a condition rather than replacing it --
   * a man on fire standing in fire takes both -- but two overlapping zones give the larger and not
   * the sum, which `groundAt` decides: standing where two fires meet is standing in a fire.
   */
  const bites = (actor.system.activeConditions ?? [])
    .filter(c => CARDRPG.conditions[c.key]?.damagePerTurn);
  const underfoot = groundFor(actor).damage ?? 0;
  const damage = bites.reduce((n, c) => n + (c.value ?? 1), 0) + underfoot;
  if (damage > 0) await applyHarm(actor, damage);
  // An entry made during turn setup goes through the arrival hook, including its reactions.
  if (runnerTurn) await finishSceneUseRunner(token, runnerTurn, startingSquare);
  /* [BUILT 2026-12-27] A broken Cowardly creature runs; a Commander sends one ally forward. */
  if (actor.type === "npc" && (actor.system.health?.value ?? 0) > 0) {
    if (fleeing(actor)) await flee(actor);
    else {
      await commanderOrders(actor);
      /* [RULED 2026-12-30] And it is aimed by its target priority, unless its intent does
       * nothing this round or it is a mount, which never attacks. */
      const intent = deckOf(actor, "intent")?.cards.contents[0];
      if (!(intent && isDeadCard(intent)) && !(actor.system.capabilities ?? []).includes("mount")) {
        await aimByPriority(actor, token?.object ?? null);
      }
    }
  }
}

/**
 * **And the acting figure is topped up at the start of their own turn.**  **[BUILT 2026-11-22]**
 *
 * The round already refilled everybody (above). This is the **second** fill, and what it covers
 * is the cards spent since: reactions, mostly, which is the one way a hand empties on somebody
 * else's turn.
 *
 * **It is a change to the written rule, and worth stating as one.**  **[RULED 2026-11-22]**
 * core-rules 3 refills once, at the top of the round, so a player who reacted three times before
 * their turn acted with two cards -- and a player who reacted three times *after* their turn
 * acted with five. The same spending, a different price, decided by where initiative put them.
 * A fill at the top of each figure's own turn puts the refill at the same point in everybody's
 * personal cycle, which is what the round-start version was reaching for.
 *
 * **What it costs is a real cost**: reactions before your turn no longer thin the hand you act
 * with, so a reaction is paid for in stamina and in the card itself rather than in what you can
 * do next. That is the trade, written down so it can be reversed by deleting one line if the
 * table finds reactions too cheap.
 *
 * **The button stays, and it is not redundant.** Out of combat there is no turn to start, so a
 * scene still deals from the corner; a hand thinned mid-turn by Burn can still be topped up.
 * What it is no longer is the only way to get cards.
 *
 * **Idempotent on the key**, which is what lets the round and the turn both call it: the first
 * figure in the order is refilled by the round under the same key its own turn would use, so the
 * second call does nothing rather than re-reading every pile to draw zero cards.
 *
 * **The marker moved onto the actor.** `dealtAt` was a field on the tray -- one client's memory
 * of what that client had clicked -- and the deal happens on the GM's machine now, for somebody
 * else's character. A flag on the actor is the one answer every client reads, so the corner greys
 * out on the player's screen for the turn their hand arrived on instead of inviting a second deal
 * that would draw nothing.
 *
 * @param {Actor} actor the character whose turn is starting
 * @param {string} at the turn's key, from `turnKey` -- the SAME string the tray compares against
 */
export async function dealTurnHand(actor, at) {
  if (!actor || actor.type !== "character") return null;
  if (actor.getFlag("cardrpg", "dealtAt") === at) return null;

  const result = await refill(actor, { handlers: { rage: applyRage } });
  await actor.setFlag("cardrpg", "dealtAt", at);

  /*
   * Said only when the deck could not fill the hand, and asked of the HAND rather than of what
   * was drawn -- `handShort` is the predicate, shared with the deck button so the two cannot
   * disagree about what being short means.
   */
  const missing = handShort(actor, result.short);
  if (missing) {
    await ChatMessage.create({
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> draws, and the deck runs `
        + `out: <strong>${missing}</strong> short of a full hand. Catch Breath buys the stamina `
        + `that lets the discard cycle back.</p></div>`,
      whisper: ChatMessage.getWhisperRecipients("GM")
    });
  }
  return result;
}

/**
 * **Whose turn just ended, and which round it ended in.**
 *
 * Derived from the order rather than read off `combat.previous`: the combatant one step back from
 * the current index IS the one who just finished, and at a round boundary the modular step takes
 * the last combatant of the previous round, which is the right answer and the case a hand-rolled
 * `turn - 1` gets wrong.
 *
 * The round matters as much as the actor. A creator who acts last in the order sees `combat.round`
 * increment before this runs, so a tick that compared against the CURRENT round would tick a
 * condition on the very turn it was applied -- for exactly the creatures at the bottom of the
 * order and no others, which is the kind of bug that reads as bad luck for a month.
 */
function turnJustEnded(combat, index = null, round = null) {
  const turns = combat.turns ?? [];
  /* The index the hook announced, not the one the combat still reports: see `turnOf`. */
  const at = Number.isInteger(index) ? index : combat.turn;
  if (!turns.length || at === null || at === undefined) return null;
  const wrapped = at === 0;
  // Nothing has ended yet on the first turn of the first round.
  const now = Number.isInteger(round) ? round : (combat.round ?? 0);
  if (wrapped && now <= 1) return null;
  const combatant = turns[(at - 1 + turns.length) % turns.length];
  return { actor: combatant?.actor ?? null, round: now - (wrapped ? 1 : 0) };
}

/**
 * **The card *Nothing Held Back* kept, if it was not played.**  **[BUILT 2026-12-27]**
 *
 * *Burn your hand but one, and that card must be played this turn.* A turn that ended with it still
 * in hand sends it to the discard, so the hand is empty either way. The marker is cleared at the
 * end of the turn that set it, and one from another fight is ignored.
 */
async function dropKeptCard(combat, actor) {
  const kept = actor.getFlag?.("cardrpg", "keptCard");
  if (!kept) return;
  await actor.unsetFlag("cardrpg", "keptCard");
  const hand = deckOf(actor, "actionHand");
  if (kept.combat !== combat.id || !hand?.cards?.has(kept.card)) return;
  const name = hand.cards.get(kept.card)?.name ?? "the kept card";
  await move(hand, deckOf(actor, "actionDiscard"), [kept.card]);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p><strong>${actor.name}</strong> held <em>${name}</em> back `
      + "after all: it goes to the discard.</p></div>"
  });
}

/** Tick every condition whose creator is this actor, wherever the victim sits in the order. */
async function tickConditionsCreatedBy(combat, creator, endedRound) {
  for (const combatant of combat.combatants) {
    const victim = combatant.actor;
    if (!victim) continue;

    const stored = victim.system.toObject().conditions ?? [];
    if (!stored.length) continue;

    const kept = [];
    const ended = [];
    let changed = false;
    for (const condition of stored) {
      const cfg = CARDRPG.conditions[condition.key] ?? {};
      if (cfg.noDuration || condition.duration === null) { kept.push(condition); continue; }

      if (condition.poisonCasts?.length) {
        const before=condition.poisonCasts;
        condition.poisonCasts=tickDraughts(before,endedRound,id=>id===creator.id ||
          (victim.id===creator.id && !combat.combatants.some(c=>c.actor?.id===id)));
        changed ||= condition.poisonCasts.length!==before.length || condition.poisonCasts.some((c,i)=>c!==before[i]);
      }

      // Its own creator's turn, or the victim's own turn if the creator has left the fight.
      const creatorGone = condition.creatorId
        && !combat.combatants.some(c => c.actor?.id === condition.creatorId);
      const mine = condition.creatorId === creator.id
        || (!condition.creatorId && victim.id === creator.id)
        || (creatorGone && victim.id === creator.id);

      if (!mine) { kept.push(condition); continue; }
      /*
       * **Not on the turn it was applied.** The duration starts when the creator's turn ends, and
       * the turn it was applied on is a turn that ends -- so without this a `duration: 1` would
       * tick the instant it landed and nobody, creator or ally, would ever see it in play.
       */
      if (condition.round !== null && condition.round !== undefined
        && condition.round === endedRound) { kept.push(condition); continue; }

      const duration = condition.duration - 1;
      changed = true;
      if (duration > 0) kept.push({ ...condition, duration });
      else if (condition.pact) ended.push(condition.pact);
    }

    if (changed) await victim.update({ "system.conditions": kept });
    /* **A loan that ran out is paid for**, after the update so the price lands on what is left. */
    for (const god of ended) await collectPact(victim, god);
  }
}

/** A numeric recharge counts the owner's own turns. */
async function tickRecharges(actor) {
  for (const slate of actor.items) {
    if (!slate.system.drained || slate.system.drainedFor === null) continue;
    const left = slate.system.drainedFor - 1;
    await slate.update(left > 0
      ? { "system.drainedFor": left }
      : { "system.drained": false, "system.drainedFor": null });
  }
}

/* -------------------------------------------- */
/*  Going down                                  */
/* -------------------------------------------- */

/**
 * **Foundry's own skull**, by its status id, rather than a picture of one.  [2026-11-22]
 *
 * `dead` is in `CONFIG.statusEffects` in every Foundry install, it draws `icons/svg/skull.svg`,
 * and as an **overlay** it is drawn across the whole token instead of as one of the little
 * corner badges. Using it means the mark survives a token being dragged, copied or re-linked, it
 * can be taken off by hand from the token HUD, and a module that restyles conditions restyles
 * this one too -- none of which is true of a sprite this system would have to draw itself.
 */
const DOWNED_STATUS = "dead";

/** Keep unconscious characters in initiative. Remove defeated creatures by token actor UUID. */
export async function markDown(actor) {
  if (!actor) return false;

  if (actor.type === "character") {
    const dead = dyingState(actor) === "dead";
    const status = dead ? DOWNED_STATUS : "unconscious";
    const previous = dead ? "unconscious" : DOWNED_STATUS;
    if (actor.statuses?.has(previous)) await actor.toggleStatusEffect(previous, { active: false, overlay: true });
    const marked = !actor.statuses?.has(status);
    if (marked) {
      await actor.toggleStatusEffect(status, { active: true, overlay: true });
      const name = foundry.utils.escapeHTML(actor.name);
      const line = dead ? "has died." : dyingState(actor) === "stable" ? "is unconscious and stabilized."
        : "is unconscious and keeps their initiative place.";
      await ChatMessage.create({ content: `<div class="cardrpg"><p><strong>${name}</strong> ${line}</p></div>` });
    }
    // Older combats removed unconscious characters from the tracker.
    if (!dead) await restoreInitiative(actor);
    return marked;
  }

  let marked = false;
  if (!actor.statuses?.has(DOWNED_STATUS)) {
    if (CONFIG.statusEffects?.some(e => e.id === DOWNED_STATUS)) {
      await actor.toggleStatusEffect(DOWNED_STATUS, { active: true, overlay: true });
      marked = true;
    } else {
      console.warn(`Card RPG | no "${DOWNED_STATUS}" status effect to mark ${actor.name} with`);
    }
  }

  // A GM can restore a creature to its previous place if it recovers during this fight.
  const left = [];
  for (const combat of game.combats ?? []) {
    const mine = combat.combatants.filter(c => c.actor?.uuid === actor.uuid);
    if (!mine.length) continue;
    for (const c of mine) {
      left.push({
        combatId: combat.id, tokenId: c.tokenId, sceneId: c.sceneId, actorId: c.actorId,
        initiative: c.initiative, hidden: c.hidden
      });
    }
    await combat.deleteEmbeddedDocuments("Combatant", mine.map(c => c.id));
  }
  /* Only when there is something to remember: called twice on a figure already down, the second
   * call must not overwrite the place with an empty list. */
  if (left.length) await actor.setFlag("cardrpg", "downedFrom", left);

  if (marked || left.length) {
    await ChatMessage.create({
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> is down`
        + (left.length ? ", and out of the fight" : "")
        + `.</p></div>`
    });
    /* [BUILT 2026-12-27] And a Cowardly group reads its losses. */
    await checkMorale(actor);
  }
  return marked || left.length > 0;
}

/** Clear the downed state and restore any initiative place saved by the removal path. */
export async function standUp(actor) {
  if (!actor) return false;

  let stood = false;
  if (actor.statuses?.has(DOWNED_STATUS)) {
    await actor.toggleStatusEffect(DOWNED_STATUS, { active: false, overlay: true });
    stood = true;
  }
  if (actor.statuses?.has("unconscious")) {
    await actor.toggleStatusEffect("unconscious", { active: false, overlay: true });
    stood = true;
  }
  if (actor.getFlag("cardrpg", DYING_FLAG)) await actor.unsetFlag("cardrpg", DYING_FLAG);
  if (actor.getFlag("cardrpg", STANDING_FLAG)) await actor.unsetFlag("cardrpg", STANDING_FLAG);
  return await restoreInitiative(actor) || stood;
}

async function restoreInitiative(actor) {
  const places = actor.getFlag("cardrpg", "downedFrom") ?? [];
  if (!places.length) return false;

  const back = [];
  for (const place of places) {
    const combat = game.combats?.get(place.combatId);
    if (!combat) continue;
    /* Already there is already right: a GM who put them back by hand has settled it. */
    if (combat.combatants.some(c => c.actor?.uuid === actor.uuid)) continue;
    await combat.createEmbeddedDocuments("Combatant", [{
      tokenId: place.tokenId, sceneId: place.sceneId, actorId: place.actorId,
      initiative: place.initiative, hidden: place.hidden
    }]);
    back.push(combat);
  }
  await actor.unsetFlag("cardrpg", "downedFrom");

  if (back.length && actor.system.health?.value > 0) {
    await ChatMessage.create({
      content: `<div class="cardrpg"><p><strong>${actor.name}</strong> is back on their feet, `
        + `and back in the order at the place they drew.</p></div>`
    });
  }
  return back.length > 0;
}

/** Synchronize overlays after Health or the dying state changes. */
export async function onHealthChanged(actor, changed = {}) {
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
  if (!foundry.utils.hasProperty(changed, "system.health.value")
      && !foundry.utils.hasProperty(changed, `flags.cardrpg.${DYING_FLAG}`)) return;
  if ((actor.system.health?.value ?? 1) <= 0) {
    if (!standingAtZero(actor)) await markDown(actor);
  }
  else await standUp(actor);
}

/**
 * **What Is Left, run out.**  **[RULED 2026-12-27]** A figure still marked from a round that is
 * over -- or from a fight that is ending -- loses the mark, and if they are still at 0 they go
 * down and start dying, as they would have when they fell. Healed above 0 meanwhile, `standUp`
 * already took the mark away.
 */
export async function whatIsLeftRunsOut(actor, { fightOver = false, round = null } = {}) {
  const mark = actor?.getFlag?.("cardrpg", STANDING_FLAG);
  if (!mark) return false;
  if (!fightOver && game.combats?.get(mark.combat)?.started && (round ?? game.combats.get(mark.combat).round) === mark.round) {
    return false;
  }
  await actor.unsetFlag("cardrpg", STANDING_FLAG);
  if ((actor.system.health?.value ?? 1) > 0) return false;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p>The round is over, and <strong>${foundry.utils.escapeHTML(actor.name)}</strong> `
      + "falls: <em>What Is Left</em> has run out.</p></div>"
  });
  await markDown(actor);
  return true;
}

/* -------------------------------------------- */
/*  End of combat                               */
/* -------------------------------------------- */

/** Boundary recharges tied to the end of a fight, and the hand and discard going back. */
export async function onCombatEnd(combat) {
  if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
  /* Including the ones that said *all fight*, which is this and not a round comparison. */
  await clearGround(combat.scene ?? canvas?.scene);
  /* [BUILT 2026-12-30] Nothing Is Scrap, while the figures are still where the fight left them. */
  await repairAfterFight(combat);
  const { afterCombat } = await import("./decks.mjs");
  const restored=new Set();

  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (!actor) continue;
    /* And a fight that ends is the end of the round What Is Left was holding up. */
    await whatIsLeftRunsOut(actor, { fightOver: true });
    if (actor.type==="npc" && !restored.has(actor.uuid)) {
      restored.add(actor.uuid);
      await actor.update({"system.focus.value":actor.system.focus.max,"system.rest.tokens":actor.system.rest.max});
      await (await import("./challenges/saves.mjs")).monsterHand(actor,true);
    }

    /* **And every turn count still running**  [FIXED 2026-12-25]: core-rules 4 says a turn-counted
     * ability is simply ready outside a fight, and only the `combat` boundary was cleared here, so
     * a two-turn trick used on the last turn stayed sideways until the next fight or a rest. */
    for (const slate of actor.items) {
      if (slate.system.drained && (slate.system.active?.boundary === "combat"
        || slate.system.drainedFor !== null && slate.system.drainedFor !== undefined)) {
        await slate.update({ "system.drained": false, "system.drainedFor": null });
      }
    }
    /* **And the charged trigger rows that said the same word**, which is the other half of one
     * boundary rather than a second rule: a wand with two darts a fight has two again now. */
    await rechargeTriggers(actor, ["combat"]);
    /* Out of a fight there is time to load, so every reload weapon leaves it loaded. */
    await loadEverything(actor);
    /* And what was fired from the Unquiet Quiver comes back to it (equipment.md 9.11). */
    await returnToQuiver(actor);

    /* What this figure carries that answers the end of a fight, before the conditions are swept:
     * a trigger that wanted to read what the fight did to you has to run while it is still true. */
    await runMoment(actor, "fightEnd");
    /* [RULED 2026-12-26] The Hungry Blade's obligation: a fight in which it killed nothing costs
     * its bearer 1 bound Body Taint. Only a fight it was carried into, and only while it is in use. */
    const hungry = actor.type === "character"
      ? actor.items.find(i => i.type === "item" && i.name === "The Hungry Blade" && usableEquipment(i)) : null;
    if (hungry && actor.getFlag?.("cardrpg", "kills")?.[hungry.id] !== combat.id) {
      await resolveTaint(actor, { amount: 1, target: actor, flavour: "body", source: "The Hungry Blade", bound: true });
    }

    /* [RULED 2026-12-25] Nor does a potion drunk for the fight. */
    await endDraughts(actor, ["fight"]);
    /* Nor a spell that came round every turn of it. */
    await endRepeats(actor);

    // Conditions with a duration don't survive the fight.
    const swept = actor.system.toObject().conditions ?? [];
    const lasting = swept.filter(c => CARDRPG.conditions[c.key]?.noDuration);
    await actor.update({ "system.conditions": lasting });
    /* **And a pact's loan ends with the fight**, so the god takes its price now.  [RULED
     * 2026-12-13] */
    for (const c of swept) if (c.pact && !lasting.includes(c)) {
      await collectPact(actor, c.pact, { fightOver: true });
    }

    /* Nor does anything booked for a turn that is never coming. A grove due in two turns when the
     * last enemy fell is not a grove the next fight owes anybody. */
    await clearDue(actor);

    if (actor.type === "character") await afterCombat(actor);
    /* [RULED 2026-12-28] A fight that ends stabilizes whoever is still dying, and the stabilized wake. */
    await stabilize(actor, { line: "is stabilized as the fight ends." });
    await recoverStabilized(actor);
  }
}

/* -------------------------------------------- */
/*  Hooks                                       */
/* -------------------------------------------- */

export function registerCombatHooks() {
  Hooks.once("ready", async () => {
    if (!(game.users?.activeGM?.isSelf ?? game.user.isGM)) return;
    const actors = new Set([...game.actors, ...game.scenes.contents.flatMap(scene => scene.tokens.map(token => token.actor))]);
    for (const actor of actors) {
      if (dyingState(actor) === "dying" && actor.getFlag("cardrpg", "downedFrom")?.length) await markDown(actor);
    }
  });
  /* A round advance is a turn start as well, and only one of these two hooks fires for it: the
   * first combatant of round 3 is as much a turn start as the second combatant of round 2. Intents
   * are drawn first, because the turn start is what reveals the acting NPC's. */
  /* Every one of these hands the turn that is STARTING over in `updateData`, and the combat
   * itself still reports the one that ended. All three pass it on; `turnOf` is the one reader. */
  Hooks.on("combatRound", async (combat, updateData) => {
    await onRoundStart(combat, updateData);
    await onTurnStart(combat, updateData);
  });
  Hooks.on("combatTurn", (combat, updateData) => onTurnStart(combat, updateData));
  Hooks.on("combatStart", async (combat, updateData) => {
    /* Every reload weapon starts a fight loaded (equipment.mjs, *Reload*). **[RULED 2026-12-12]** */
    if (game.users?.activeGM?.isSelf ?? game.user.isGM) {
      for (const combatant of combat.combatants) await loadEverything(combatant.actor);
      /* [RULED 2026-12-29] Armour's Block is up as the fight starts, for the first attack. */
      for (const combatant of combat.combatants) {
        if (combatant.actor) await combatant.actor.update(blockAtOwnTurn(combatant.actor));
      }
      /* [BUILT 2026-12-31] The House Helps: indoors, the Household mage knows the doors. */
      await houseDoors(combat);
    }
    await onRoundStart(combat, updateData);
    await onTurnStart(combat, updateData);
  });
  Hooks.on("deleteCombat", combat => onCombatEnd(combat));
  /* [BUILT 2026-12-31] The surprise is the GM's call, made on the tracker before the fight starts. */
  Hooks.on("renderCombatTracker", (app, html) => {
    if (!game.user.isGM) return;
    const combat = app.viewed ?? game.combat;
    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;
    root.querySelector(".cr-surprise")?.remove();
    if (!combat || combat.started) return;
    const now = combat.getFlag("cardrpg", "surprise") ?? "";
    const box = document.createElement("div");
    box.className = "cr-surprise";
    box.innerHTML = "<label>Opens with surprise <select>"
      + [["", "No surprise"], ["party", "The party surprises"], ["foe", "The enemies surprise"]]
        .map(([value, label]) => `<option value="${value}" ${value === now ? "selected" : ""}>${label}</option>`).join("")
      + "</select></label>";
    box.querySelector("select").addEventListener("change", event => combat.setSurprise?.(event.target.value || null));
    (root.querySelector(".combat-tracker-header") ?? root.querySelector("header") ?? root).append(box);
  });
  /* Dropping to 0 is a fact about a number, so it is watched where the number is written. */
  Hooks.on("updateActor", (actor, changed) => onHealthChanged(actor, changed));
}
