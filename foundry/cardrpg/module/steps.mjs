/**
 * **The steps that need nothing but a figure, resolved in one place.**  **[BUILT 2026-12-27]**
 *
 * The step dispatcher lived in the tray, as a private method, because Strike, Cast, Defend and
 * Use need the hand, the staged halves and the equipped items. But half its verbs need none of
 * that -- a Block, a Shake, a Lift, a Heal, a Tainting, a Corrode, a Conjure, a Shape, a condition
 * that is the whole action -- and every other road a step travels had to carry its own copy of
 * them or give up. A booked step could perform a heal and nothing else; a repeat could only heal;
 * an item's trigger row put a condition on with none of the tray's rules about it.
 *
 * So those verbs live here, and every road asks this: the tray for a card half, the clock for a
 * booked step and for a repeat, the trigger runner for an item's row. A rule about a Lift written
 * here is a rule about every Lift.
 *
 * What the caller supplies is only what the road knows:
 *  - `targets`, the figures the step was played at.
 *  - `source`, the slate it came from, when it came from one.
 *  - `aim`, how to ask for a square when an area is aimed at nobody (the tray's click); a road with
 *    nobody to ask passes nothing, and an area aimed at nobody resolves at nobody.
 *  - `chosen`, when the moment already settled who it lands on (an item's trigger row): the step's
 *    own targeting -- its range, its area, *every enemy within* -- is not asked again.
 *  - `creatorId`, when the condition belongs to something other than the actor (an item).
 *  - `flat`, when a heal is the number printed rather than a draw: an item's row, as a potion is.
 */
import { CARDRPG } from "./config.mjs";
import { allied } from "./sides.mjs";
import { squaresBetween } from "./board.mjs";
import { sparedByOwnBlast, reachesAnyAlly, cannotTarget } from "./tactic-rules.mjs";
import { esc, postResult, say as sayLine } from "./chat-result.mjs";
import {
  resolveCondition, resolveHeal, resolveShake, lastShakeable, liftCondition, resolveGearEffect,
  areaTargets, healTargets, raiseOwnBlock, grantBlock, accuse, resolveConjure, resolveShape,
  grantAirBetween, alliesCovered, holdUpkeep
} from "./resolve.mjs";

/** The verbs this module resolves. A verbless step that carries a condition is one too. */
export const HAND_FREE_VERBS = Object.freeze(["block", "shake", "tainting", "corrode", "blunt", "lift",
  "heal", "conjure", "shape"]);

/** Whether a step resolves here, without the hand. */
export function handFree(step) {
  const verb = step?.verb ?? "";
  return HAND_FREE_VERBS.includes(verb) || (!verb && !!step?.condition) || (!verb && !!step?.freeReaction)
    || (!verb && !!step?.heldUp);
}


/**
 * **A condition laid beyond its reach, said in chat.**  **[BUILT 2026-12-27]** Range is not
 * enforced for a condition any more than for a Strike (`resolveAttack`): the table knows about
 * the rope. What the GM reading the log needs is the distance.
 */
export async function sayOutOfReach(actor, targets, reach) {
  /* [BUILT 2026-12-30] Where the Air Goes: no ally is out of reach of the Eternal Spirit's help. */
  const spirit = reachesAnyAlly(actor);
  const far = targets.map(target => ({ target, away: squaresBetween(actor, target) }))
    .filter(({ target }) => !(spirit && allied(target, actor)))
    .filter(({ away }) => away !== null && away > reach);
  if (!far.length) return;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="cardrpg"><p class="cr-note">Out of reach: `
      + far.map(({ target, away }) => `<strong>${esc(target.name)}</strong> is ${away} `
        + `square${away === 1 ? "" : "s"} away`).join(", ")
      + ` and this reaches ${reach}. It resolved anyway; the GM rules on it.</p></div>`
  });
}

/**
 * Resolve one hand-free step. Returns the figures it reached, or `null` when the step is not one
 * this module resolves -- the caller then does what it does with any other verb.
 */
export async function resolveHandFreeStep(actor, step, {
  targets = [], source = null, aim = null, chosen = false, creatorId = null, flat = false
} = {}) {
  if (!actor || !handFree(step)) return null;
  const aimAt = async () => (aim ? aim() : null);

  /* [BUILT 2026-12-31] *The Air Between*: the first reaction of each ally it reaches is free. */
  if (!step.verb && step.freeReaction) {
    const who = chosen && targets.length ? targets : alliesCovered(actor, step);
    return grantAirBetween(actor, who, source?.name ?? "");
  }
  /* [BUILT 2026-12-31] The Yellow's miracles: an Upkeep the caster's secondary pays. */
  if (!step.verb && step.heldUp) {
    return holdUpkeep(actor, { spell: source?.name ?? "", text: step.text ?? "", targets, silencesType: !!step.silencesType });
  }

  switch (step.verb ?? "") {
    /*
     * Block, given away. `param` is how much and `area` is how far, 1 being adjacent -- which is
     * the same pair of fields a Blast uses, because *every ally within 2* is the same shape of
     * statement as *everything within 2* and should not need a second vocabulary.
     */
    case "block": {
      /* [FIXED 2026-12-27] No reach printed: the Block is the player's own (raiseOwnBlock). */
      if (step.area === undefined || step.area === null) {
        await raiseOwnBlock(actor, step.param ?? 0);
        return [actor];
      }
      const given = await grantBlock(actor, { amount: step.param ?? 0, radius: step.area ?? 1 });
      if (!given.length) {
        ui.notifications.info("Nobody is standing close enough to cover.");
        return [];
      }
      await sayLine(actor, `<strong>${actor.name}</strong> covers `
          + given.map(g => `${g.actor.name} (Block ${g.block})`).join(", ")
          + ` until the start of ${actor.name}'s next turn.`);
      return given.map(g => g.actor);
    }

    case "shake": {
      /*
       * **The last shakeable condition** (rules review B13): no dialog, because the rule names
       * which one. Openings, Cursed, Unconscious and Burdened never count (core-rules 7).
       *
       * `step.condition` on a shake half means "this one only" rather than "apply this" -- that is
       * how a targeted counter is written (way-cards 3.6). It needs no field of its own, and it
       * means a narrow spell cannot be played as a wide one by mistake.
       */
      /* [FIXED 2026-12-27] Yours unless the step reaches somebody: *Walk It Off* and *Slip the
       * Knot* print no range, and with an enemy targeted they shook the enemy's condition. */
      const who = step.range || step.targets || chosen ? targets[0] ?? actor : actor;
      const last = lastShakeable(who, step.condition);
      if (!last) {
        ui.notifications.info(`${who.name} has nothing to shake off.`);
        return [];
      }
      await resolveShake(actor, { amount: step.param ?? 1, target: who, key: last.key });
      return [who];
    }

    /*
     * Poison and acid. Neither is a condition: Tainting deals cards into a deck and Corrode eats
     * the armour itself (core-rules 8).
     *
     * **All three through the one mapping in resolve.mjs**, which the critical deck's riders and
     * an attack's own rider go through as well -- so a fourth is added in one place.
     *
     * Tainting keeps the `targets.length ? targets : [actor]` fallback and the other two do not,
     * because a dose with nobody named is a dose you took yourself -- *Hold to the Bargain* and
     * the obediences spend Taint on the caster -- while corroding nobody's armour is nothing.
     */
    case "tainting": {
      /* [BUILT 2026-12-27] An area of Tainting reaches whoever stands in it, as an area condition
       * does (*The Poisoned Well*); with nobody targeted it is aimed at a square. */
      let dosed = targets;
      if (!chosen && step.area && step.areaKind) {
        const point = targets.length ? null : await aimAt();
        if (!targets.length && !point) return [];
        dosed = areaTargets(targets[0], step.area, { aimed: step.areaKind === "aimed", actor, point }) ?? targets;
        if (step.areaKind !== "aimed" && sparedByOwnBlast(actor)) {
          dosed = dosed.filter(t => t !== actor && t.id !== actor.id);
        }
        if (!dosed.length) {
          ui.notifications.info("Nobody stands in it.");
          return [];
        }
      }
      const dosedAll = dosed.length ? dosed : [actor];
      for (const t of dosedAll) {
        await resolveGearEffect(actor, {
          step, target: t, source: source?.name ?? "", school: source?.system?.source ?? ""
        });
      }
      return dosedAll;
    }

    case "corrode":
    case "blunt":
      for (const t of targets) await resolveGearEffect(actor, { step, target: t, source: source?.name ?? "" });
      return targets;

    case "lift": {
      // Any one named condition, whatever its duration (rules review B13): what has no duration
      // to spend, and what Shake Off could also reach. Openings and Unconscious are neither.
      const who = targets[0] ?? actor;
      const options = (who.system.activeConditions ?? [])
        .filter(c => CARDRPG.liftable(c.key) || CARDRPG.shakeable(c.key))
        .filter(c => !step.condition || c.key === step.condition || c.key === step.alsoLifts);
      if (!options.length) {
        ui.notifications.info(`${who.name} has nothing to lift.`);
        return [];
      }
      const key = options.length === 1 ? options[0].key : await foundry.applications.api.DialogV2.wait({
        window: { title: "Lift" },
        content: `<div class="cardrpg"><p>Which does ${who.name} have lifted?</p></div>`,
        buttons: [
          ...options.map(c => ({
            action: c.key,
            label: game.i18n.localize(CARDRPG.conditions[c.key]?.label ?? c.key)
          })),
          { action: "cancel", label: "None", callback: () => null }
        ],
        modal: true,
        rejectClose: false
      });
      const lifted = key ? options.find(c => c.key === key) : null;
      if (key) await liftCondition(actor, { target: who, key });
      /* [BUILT 2026-12-27] `accuses`: whoever put it there is Judged (*Steady the Hand*). */
      if (lifted && step.accuses) await accuse(actor, lifted);
      return lifted ? [who] : [];
    }

    case "heal": {
      /* **Whoever the step names.**  [FIXED 2026-11-21] Read through `healTargets`, so a heal
       * played now, one booked for later and one that repeats cannot answer differently. A row the
       * moment aimed lands on the figures the moment chose. */
      const who = chosen && targets.length ? targets : healTargets(actor, step);
      for (const target of who) {
        await resolveHeal(actor, { amount: step.param ?? 0, target, source: source?.name ?? "", flat });
      }
      return who;
    }

    /*
     * Conjuring and shaping both read their own sub-schema rather than the step's bare numbers,
     * because what separates the lesser necromancy from the greater is entirely how many, how
     * long and at what price.
     */
    case "conjure":
      await resolveConjure(actor, { step });
      return [actor];

    case "shape":
      await resolveShape(actor, { step });
      return [actor];

    /* A condition with no verb of its own: the effect IS the action, so it saves. One that rides
     * on a Strike or Cast is handled by the attack, after that verb has resolved. */
    default: {
      let aimed = targets;
      let point = null;
      if (!chosen) {
        /* [FIXED 2026-12-26] *Fade*: a step that says `self` lands on whoever plays it. */
        if (step.targets === "self") aimed = [actor];
        /* [BUILT 2026-12-27] *Roar*: every enemy within the step's range, whoever is targeted. */
        else if (step.targets === "enemiesInRange" && !step.area) {
          aimed = areaTargets(actor, step.range ?? 1, { aimed: true, actor }) ?? aimed;
          if (!aimed.length) {
            ui.notifications.info(`No enemy is within ${step.range ?? 1}.`);
            return [];
          }
        }
        /* An area condition with nobody targeted is aimed at a square, as an attack's is. */
        if (!aimed.length) {
          /* With no area and nobody targeted it is said, and the GM applies it. [CHANGED 2026-12-24] */
          if (!(step.area && step.areaKind)) {
            const named = game.i18n.localize(CARDRPG.conditions?.[step.condition]?.label ?? step.condition);
            await postResult({ outcome: "Played", tone: "plain", title: named, who: actor.name,
              headline: `${named}, on nobody targeted`,
              notes: ["The GM says who it affects."] }, { actor });
            return [];
          }
          point = await aimAt();
          if (!point) return [];
        }
      } else if (step.targets === "self") aimed = [actor];
      if (step.ground?.onCancel && aimed.length !== 1) {
        ui.notifications.warn("Select one target.");
        return [];
      }
      let affected = !chosen && step.area && step.areaKind
        ? areaTargets(aimed[0], step.area, { aimed: step.areaKind === "aimed", actor, point }) ?? aimed
        : aimed;
      if (!chosen) {
        /* [BUILT 2026-12-30] The Sphere Holds: your own Blast spares you, and only you. */
        if (step.area && step.areaKind !== "aimed" && sparedByOwnBlast(actor)) {
          affected = affected.filter(t => t !== actor && t.id !== actor.id);
        }
        /* [BUILT 2026-12-27] Out of reach is said, as a Strike's is, and still resolves. */
        if (!step.area && !["self", "enemiesInRange"].includes(step.targets)) {
          await sayOutOfReach(actor, affected, step.range ?? 1);
        }
        /* [RULED 2026-12-31] At Home in the Dark refuses a condition aimed at one figure, as it
         * refuses a Strike: an area still reaches. */
        if (!step.area) {
          const refused = affected.map(target => cannotTarget(actor, target, { verb: "cast" })).filter(Boolean);
          for (const why of refused) {
            await sayLine(actor, `${esc(why)}`);
          }
          affected = affected.filter(target => !cannotTarget(actor, target, { verb: "cast" }));
        }
      }
      /* A spell's condition is a Cast, which an adjacent enemy makes easier to resist (C6). */
      const cast = source?.type === "spell";
      await Promise.all(affected.map(target => resolveCondition(actor, { step, target, cast,
        ...(creatorId ? { creatorId } : {}),
        poisonCaster: source?.name === "The Kingmaker's Draught" ? actor.uuid : null })));
      return affected;
    }
  }
}
