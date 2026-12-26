/**
 * **The skill side of the tray, played the way an action card is.**  [BUILT 2026-12-23]
 *
 * A check, a stage of a challenge and a save used to open a form: one select for *your half*, one
 * for *the other half*, one each for a tool, worn gear, the circumstances and a GM ruling. The
 * action side never had one -- you click the half on the card and it goes into the Primary or the
 * Secondary stack, and what bears on it lays itself in beside it. This is that, for approach cards.
 *
 * - **A half is clicked on the card in hand.** The primary on one card, the secondary on another,
 *   because `combine` will not pair two halves of one card or two of one kind.
 * - **What is not a choice is laid in without asking**: the features that add to the approach,
 *   the conditions that sway the draw, gear that hinders it -- and, for each bonus group, the best
 *   item whose line names no situation, which the player may take out again. An item that names a
 *   situation (*locks and mechanisms*) is added from the Items deck, one item per group.
 * - **The challenge is a card** in the column where a creature's intent card sits: the stage, the
 *   opposition, and for the GM its hint and difficulties.
 * - **The draw** is worked out on the GM's side from the halves, the stage's own advantage and the
 *   claim on the tray, so there is no ruling to pick here either.
 *
 * Everything here builds plain objects for the template. The tray keeps the state
 * (`{ picks, items, removed, help }`) and calls back in with it.
 */
import { CARDRPG } from "../config.mjs";
const esc = value => foundry.utils.escapeHTML(String(value ?? ""));
import { collectSkillBonuses, readEdge, edgeLine } from "../resolve.mjs";
import { deckOf, isReserved, artOf, conditionArt } from "../decks.mjs";
import { usableEquipment } from "../equipment.mjs";
import { halvesOf, versatileApproach, combine, totals, modeName } from "./play.mjs";
import { hand, contribute, suggestedItems, helpsCheck, withItem, groupsOf } from "./selection.mjs";
import { stageContext } from "./player.mjs";
import { staged, ALLOW_MAX } from "./runtime.mjs";
import { answersFor } from "./saves.mjs";
import { APPROACHES } from "./rules.mjs";

const HALVES = ["primary", "secondary"];
const label = approach => game.i18n.localize(CARDRPG.approaches[approach]?.label ?? approach);
const icon = approach => CARDRPG.approaches[approach]?.icon;

/* `items` are put in by hand; `removed` are suggestions the player took out again. */
export const emptySkill = () => ({ picks: [], items: [], removed: [], help: "", key: "" });

/**
 * **What this character is being asked to answer, if anything.** A save comes first: it interrupts
 * a challenge, and the challenge waits for it (runtime `interruptSelections`).
 */
export function skillCall(actor) {
  if (actor?.type !== "character") return null;
  const save = actor.getFlag("cardrpg", "pendingSave");
  if (save?.id && save.phase) {
    /* `mine` is who MAY play: the owner, so the GM always can [RULED 2026-12-24]. Whose tray opens
     * by itself is still `answersFor` (saves.mjs): the player's when one is on. */
    return { kind: "save", save, key: "save/" + save.id + "/" + save.phase, mine: actor.isOwner,
      targets: save.targets ?? null };
  }
  const run = staged();
  /* Nothing called for this character: their cards still play, as a free check (runtime.mjs). */
  if (!run?.who?.includes(actor.id)) return { kind: "free", key: "free", mine: actor.isOwner, targets: null };
  const ctx = stageContext(actor, run);
  return { kind: "stage", run, ctx, key: "stage/" + run.id + "/" + run.stage + "/" + run.attemptId,
    mine: actor.isOwner, targets: game.user.isGM ? run.targets ?? null : null };
}

/**
 * Drop what the table took away: an accepted offer that was withdrawn is gone for good, so a
 * second offer from the same ally is offered again rather than taken in its place.
 */
export function tidy(actor, state, call) {
  if (state.help && !(call?.kind === "stage" && call.run.offers?.some(o => o.actor === state.help && o.lead === actor.id)))
    state.help = "";
}

/** Whether a half can be staged now, and if not, why. */
function playable(actor, call) {
  if (!call) return "Nothing to answer yet. The GM calls for checks, saves and challenges.";
  if (!call.mine) return "Someone else answers for this character.";
  if (call.kind === "free") return actor.system.focus.value ? "" : "No Focus left. Rest to regain it.";
  if (!actor.system.focus.value) return "No Focus left. Rest to regain it.";
  if (call.kind === "save") return call.save.phase === "play" ? "" : "Decide about the token first.";
  const ctx = call.ctx;
  if (ctx.won || ctx.lost) return "This challenge is over.";
  if (ctx.pending) return "An attempt is waiting on a token.";
  if (!ctx.acting) return "Not your attempt to make right now.";
  return "";
}

/** The staged halves that are still in hand, in Primary, Secondary order. */
export function livePicks(actor, state) {
  const options = hand(actor);
  return state.picks
    .map(p => options.find(o => o.card === p.card && o.side === p.side && o.approach === p.approach))
    .filter(Boolean)
    .sort((a, b) => a.side - b.side);
}

/** The accepted offer of help, if it is still on the table. */
function helpOffer(actor, state, call) {
  if (call?.kind !== "stage" || !state.help) return null;
  return call.run.offers?.find(o => o.actor === state.help && o.lead === actor.id) ?? null;
}

/**
 * **Every item in the attempt, and how it got there**: the one a treatment requires, the ones put in
 * by hand, and the general ones the tray lays in for each group still empty.
 */
function itemsIn(actor, state, call) {
  const required = call?.kind === "stage" ? call.ctx.requiredItem : "";
  let chosen = (state.items ?? []).filter(id => helpsCheck(actor.items.get(id)));
  if (required && actor.items.get(required)) chosen = withItem(actor, chosen, required);
  const approaches = livePicks(actor, state).map(p => p.approach);
  const suggested = approaches.length ? suggestedItems(actor, approaches, { chosen, removed: state.removed ?? [] }) : [];
  return [
    ...chosen.map(id => ({ item: actor.items.get(id), how: id === required ? "required" : "chosen" })),
    ...suggested.map(id => ({ item: actor.items.get(id), how: "suggested" }))
  ];
}

/* -------------------------------------------- */
/*  Staging                                     */
/* -------------------------------------------- */

/**
 * Click a half: stage it, or take it back if it is already staged. Returns a warning or "".
 * A half replaces whatever was on its side; two halves of one card cannot both be staged.
 */
export function stageHalf(actor, state, call, cardId, side) {
  const why = playable(actor, call);
  if (why) return why;
  const at = state.picks.findIndex(p => p.card === cardId && p.side === side);
  if (at >= 0) { state.picks.splice(at, 1); return ""; }
  const card = deckOf(actor, "skillHand")?.cards.get(cardId);
  const half = card && halvesOf(card).find(h => h.side === side);
  if (!half || card.type !== "skill" || isReserved(card)) return "That card cannot be played.";
  if (state.picks.some(p => p.card === cardId)) return "Both halves must come from different cards.";
  const others = state.picks.filter(p => p.side !== side);
  if (others.length + 1 > actor.system.focus.value) return "One Focus per card, and you have " + actor.system.focus.value + ".";
  const approach = half.wild ? versatileApproach(others, call?.targets) : half.approach;
  state.picks = [...others, { card: cardId, side, approach }];
  // Your own half and an ally's cannot share a side.
  if (helpOffer(actor, state, call)?.half.side === side) state.help = "";
  return "";
}

/** Turn a Versatile half to the next approach. */
export function cycleApproach(state, side) {
  const pick = state.picks.find(p => p.side === side);
  if (!pick) return;
  pick.approach = APPROACHES[(APPROACHES.indexOf(pick.approach) + 1) % APPROACHES.length];
}

/** Accept an ally's offered half, or decline it again. */
export function toggleHelp(actor, state, call, helper) {
  if (state.help === helper) { state.help = ""; return ""; }
  const offer = call?.kind === "stage" && call.run.offers?.find(o => o.actor === helper && o.lead === actor.id);
  if (!offer) return "That offer has been withdrawn.";
  state.help = helper;
  state.picks = state.picks.filter(p => p.side !== offer.half.side);
  return "";
}

/** Lay an item in the stack, or take it out. One item per bonus group. */
export function toggleItem(actor, state, item, call) {
  if (!helpsCheck(item)) return "Only an item with an approach line helps a check, and only while it is worn, held or packed where it belongs.";
  const now = itemsIn(actor, state, call).find(entry => entry.item.id === item.id);
  if (now) return removeItem(actor, state, item.id, call);
  state.items = withItem(actor, state.items ?? [], item.id);
  state.removed = (state.removed ?? []).filter(id => id !== item.id);
  return "";
}

/** Take an item out of the stack. A required one stays. */
export function removeItem(actor, state, id, call) {
  const now = itemsIn(actor, state, call).find(entry => entry.item.id === id);
  if (now?.how === "required") return "This check needs it.";
  if ((state.items ?? []).includes(id)) state.items = state.items.filter(other => other !== id);
  else state.removed = [...new Set([...(state.removed ?? []), id])];
  return "";
}

/** What Attempt, Save or Assist sends. */
export function selectionFor(actor, state, call) {
  const picks = livePicks(actor, state);
  return { picks, items: itemsIn(actor, state, call).map(entry => entry.item.id),
    helper: helpOffer(actor, state, call)?.actor ?? "" };
}

/* -------------------------------------------- */
/*  The hand                                    */
/* -------------------------------------------- */

export function handCards(actor, state, call) {
  const why = playable(actor, call);
  const cards = deckOf(actor, "skillHand")?.cards.contents ?? [];
  return cards.map(card => {
    const blocked = why || (card.type !== "skill" ? "Not an approach card." : isReserved(card) ? "Held back." : "");
    return {
      id: card.id,
      name: card.name,
      art: artOf(card),
      wild: !!card.system.wild || !!card.system.support?.wild,
      edge: card.system.edge ?? "",
      sort: card.system.value ?? 0,
      halves: halvesOf(card).map(h => {
        const pick = state.picks.find(p => p.card === card.id && p.side === h.side);
        const name = HALVES[h.side];
        return {
          name, side: h.side,
          icon: icon(h.approach),
          text: (h.wild ? "Versatile" : label(h.approach)) + " " + h.value + (h.benefit ? " · " + h.benefit : ""),
          staged: !!pick,
          blocked,
          tip: blocked || (pick ? "Staged as your " + name + ". Click to take it back."
            : "Play this as your " + name + (h.wild ? ", as any approach" : "") + ".")
        };
      })
    };
  }).sort((a, b) => b.sort - a.sort || a.name.localeCompare(b.name));
}

/* -------------------------------------------- */
/*  The two stacks                              */
/* -------------------------------------------- */

function itemCard(item, note, extra = {}) {
  return { id: item.id, name: item.system.shownName ?? item.name, art: artOf(item), slate: true,
    lines: [item.system.bonus?.approach ? label(item.system.bonus.approach === "any" ? "any" : item.system.bonus.approach)
      + " +" + item.system.bonus.value : ""].filter(Boolean), note, fixed: true, ...extra };
}

/** Conditions that move a draw for this approach: the same reading as `conditionSway`. */
function conditionsFor(actor, approach) {
  return (actor.system.activeConditions ?? []).filter(c => {
    const cfg = CARDRPG.conditions[c.key];
    if (!cfg?.grantsAdvantage && !cfg?.drawsWithDisadvantage && !cfg?.disadvantageOn?.length) return false;
    const reaches = !cfg.advantageOn?.length || cfg.advantageOn.includes(approach);
    return cfg.drawsWithDisadvantage || (cfg.disadvantageOn ?? []).includes(approach)
      || (cfg.grantsAdvantage && reaches);
  });
}

export function skillStacks(actor, state, call) {
  const picks = livePicks(actor, state);
  const offer = helpOffer(actor, state, call);
  const offers = call?.kind === "stage" ? (call.run.offers ?? []).filter(o => o.lead === actor.id) : [];
  const items = itemsIn(actor, state, call);
  const seen = new Set();
  const landed = (item, side) => {
    const a = item.system.bonus.approach;
    const match = picks.find(p => p.approach === a || a === "any");
    return (match?.side ?? 0) === side;
  };

  return HALVES.map((half, side) => {
    const cards = [];
    const pick = picks.find(p => p.side === side);
    if (pick) {
      const card = deckOf(actor, "skillHand")?.cards.get(pick.card);
      cards.push({ id: pick.card, name: card?.name ?? pick.title, art: card ? artOf(card) : "",
        icon: icon(pick.approach), action: true,
        lines: [(pick.versatile ? "Versatile → " : "") + label(pick.approach) + " " + pick.value
          + (pick.benefit ? " · " + pick.benefit : "")],
        cycle: pick.versatile,
        note: half + " half",
        tip: "Click to put it back in your hand." });
    }
    for (const o of offers.filter(o => o.half.side === side)) {
      const on = offer?.actor === o.actor;
      cards.push({ id: "help." + o.actor, name: o.name + " helps", icon: icon(o.half.approach),
        lines: [o.half.title + " · " + label(o.half.approach) + " " + o.half.value],
        helper: o.actor, assisted: true, disabled: !on,
        note: on ? "Helping · click to decline" : "Offered · click to accept",
        tip: on ? "Their half joins this attempt and costs them 1 Focus." : "Click to take their half instead of your own " + half + "." });
    }
    const approaches = [pick?.approach, offer?.half.side === side ? offer.half.approach : null].filter(Boolean);
    for (const approach of approaches) {
      // A feature's bonus counts once per approach, so it is shown once.
      if (seen.has(approach)) continue;
      seen.add(approach);
      for (const bonus of collectSkillBonuses(actor, approach).applied) {
        const feature = actor.items.find(i => i.type === "feature" && i.name === bonus.name);
        cards.push({ id: feature?.id ?? bonus.name, name: bonus.name, art: feature ? artOf(feature) : "",
          slate: true, fixed: true, lines: [feature?.system.text].filter(Boolean),
          note: "+" + bonus.value + " to " + label(approach),
          tip: (feature ? "A feature" : "A potion you drank") + ": it adds to every " + label(approach)
            + " check, so it is here by itself." });
      }
      for (const c of conditionsFor(actor, approach)) {
        const rule = CARDRPG.conditions[c.key] ?? {};
        cards.push({ id: "condition." + c.key, name: game.i18n.localize(rule.label ?? c.key), icon: rule.icon,
          art: conditionArt(c.key), slate: true, fixed: true, condition: true,
          note: rule.drawsWithDisadvantage ? "Disadvantage" : "Advantage",
          tip: "A condition, not a choice: it moves this draw and cannot be taken out." });
      }
      for (const item of actor.items.filter(i => i.system.approachDrawback === approach && usableEquipment(i))) {
        cards.push(itemCard(item, "Disadvantage", { tip: "Your gear hinders " + label(approach) + "." }));
      }
    }
    for (const { item, how } of picks.length ? items : []) {
      if (!landed(item, side)) continue;
      const situation = String(item.system.bonus?.situation ?? "").trim();
      cards.push(itemCard(item, how === "required" ? "Required" : how === "suggested" ? "Added for you" : "Added",
        how === "required" ? { tip: "This check needs it." }
          : { fixed: false, removable: item.id, tip: (situation ? "Helps with " + situation + ". " : "")
            + "One item per group. Click to take it out." }));
    }
    return { half, label: half === "primary" ? "Primary" : "Secondary", cards };
  });
}

/* -------------------------------------------- */
/*  What it adds up to                          */
/* -------------------------------------------- */

/**
 * The line under the stacks: the scores, the draw and the Focus it costs, worked out the way the
 * GM's side will. A play the GM would refuse says why instead, and Play stays shut.
 */
export function preview(actor, state, call) {
  const picks = livePicks(actor, state);
  if (!picks.length) return { line: "", ok: false };
  const sel = selectionFor(actor, state, call);
  const save = call?.kind === "save" && !call.save.check;
  const bonuses = call?.kind === "save" ? call.save.bonuses ?? {} : {};
  try {
    const parts = contribute(actor, picks, sel, { save, bonus: a => bonuses[a] ?? 0,
      fits: call?.kind === "stage" ? call.ctx.fits ?? [] : [] });
    const offer = helpOffer(actor, state, call);
    // A helper's item counts only in a group the lead has left empty (selection.mjs).
    const filled = groupsOf(actor, sel.items);
    if (offer) parts.push({ ...offer.half, bonus: (offer.half.bonus ?? 0)
      - [...filled].reduce((sum, g) => sum + (offer.adds?.[g] ?? 0), 0) });
    const claim = readEdge(actor);
    const mode = call?.kind === "save" ? Number(call.save.mode ?? 0) : call?.run?.stages?.[call.run.stage]?.mode ?? 0;
    const play = combine(parts, { ritual: call?.kind === "stage" ? call.ctx.ritualBonus : 0, mode,
      edge: claim?.mode ?? 0, edgeWhy: edgeLine(claim) });
    const versus = call?.targets ? " vs " + totals(call.targets) : "";
    const why = play.reasons.length ? " (" + play.reasons.join(", ") + ")" : "";
    /*
     * **The figures in bold, the reasons in plain**  [CHANGED 2026-12-24]: each approach and its
     * number, the draw's mode and the Focus it costs are what a player reads before pressing Play;
     * what is in brackets says why, and stays quiet.
     */
    const bold = text => "<strong>" + esc(text) + "</strong>";
    const named = scores => Object.entries(scores).filter(([, n]) => Number.isFinite(n))
      .map(([a, n]) => bold(a.charAt(0).toUpperCase() + a.slice(1) + " " + n)).join(" / ");
    const html = named(play.scores) + (call?.targets ? " vs " + named(call.targets) : "")
      + " · " + bold(modeName(play.mode)) + esc(why) + " · " + bold(picks.length + " Focus")
      + (offer ? " · " + esc(offer.name) + " spends 1" : "");
    return { ok: true, html, line: totals(play.scores) + versus + " · " + modeName(play.mode) + why
      + " · " + picks.length + " Focus" + (offer ? " · " + offer.name + " spends 1" : "") };
  } catch (error) {
    return { ok: false, line: error.message, html: esc(error.message) };
  }
}

/* -------------------------------------------- */
/*  The challenge card                          */
/* -------------------------------------------- */

/**
 * The card in the play column. `steps` are `stageAction` buttons and `decisions` answer a save;
 * they are kept apart so the template can name each action literally.
 */
/*
 * **The GM's two controls on the card**  [BUILT 2026-12-23]: a minus and a plus that move every
 * difficulty by one, for the rest of the challenge or for this save, and an X that closes it. A
 * player's copy has neither. The difficulty is locked while a drawn result waits for its token
 * decision, because by then it has already been compared.
 */
const signed = n => (n > 0 ? "+" + n : n < 0 ? "\u2212" + -n : "\u00b10");
function gmControls(value, locked, closeTip, closeLocked = false, allow = null) {
  return {
    adjust: { value: signed(value), locked, tip: locked ? "The draw has been made. Settle it first." : "" },
    /* [BUILT 2026-12-25] The failure allowance, beside the modifier: a counted challenge only. */
    allow,
    close: { tip: closeLocked ? "Settle the pending decision first." : closeTip, disabled: closeLocked }
  };
}

export function challengeCard(actor, call) {
  if (!call || call.kind === "free") return null;
  const gm = game.user.isGM;
  if (call.kind === "save") {
    const s = call.save;
    const token = s.phase === "token";
    return {
      ...(gm ? gmControls(s.adjust ?? 0, token, "Call off this " + (s.check ? "check" : "save") + ". The danger passes.") : {}),
      kind: "save", title: s.why ?? s.title, meta: s.check ? "Check" : "Save",
      goal: actor.name,
      rows: [["Difficulties", totals(s.targets ?? {})], ["On failure", s.failure], ["With a token", s.partial]]
        .filter(([, v]) => v).map(([k, v]) => ({ label: k, value: v })),
      notes: [!call.mine ? "Waiting for " + actor.name + "'s player."
          : gm && !answersFor(actor) ? actor.name + "'s player is on and may answer. You can answer for them." : "",
        token ? "The draw fell short. A token turns it into " + (s.relief ?? s.partial) + "." : ""].filter(Boolean),
      strong: [], steps: [],
      decisions: !call.mine ? [] : token
        ? [{ choice: "pay", label: "Spend one token · " + (s.relief ?? s.partial), disabled: !actor.system.rest.tokens },
          { choice: "fail", label: "Accept the effect" }]
        : s.check ? [] : [{ choice: "accept", label: "Accept full effect",
          tip: "Take the effect without spending cards, Focus or tokens." }]
    };
  }
  const c = call.ctx;
  const steps = [];
  const strong = [];
  const notes = [];
  if (c.won) strong.push("Challenge won");
  else if (c.lost) strong.push("Challenge failed" + (c.consequence ? " · " + c.consequence : ""));
  else {
    if (c.danger) strong.push("One more failure ends this challenge.");
    if (c.paymentLine) notes.push(c.paymentLine);
    if (c.pending) {
      strong.push(c.pending.name + " · " + c.pending.total + " vs " + c.pending.dc + " · " + c.pending.face);
      if (c.pay) {
        steps.push({ step: "pay", label: "Spend 1 token · +" + c.pending.boost + " · " + (c.pending.decisive ? "Full success" : "Partial") });
        steps.push({ step: "accept", label: "Accept failure" });
      } else notes.push("Waiting for a decision.");
    } else if (c.acting) {
      if (c.offered) steps.push({ step: "withdraw", label: "Withdraw help" });
      if (c.canSurvey) steps.push({ step: "survey", label: "Survey · Surveyor's Chain" });
      steps.push({ step: "refresh", label: "Refresh · 1 token", disabled: !c.canRefresh });
      if (c.offerNames) notes.push("Help offered by " + c.offerNames + ". It is in your stacks.");
    } else notes.push("Waiting for the other participants.");
    if (c.canDrink) steps.push({ step: "drink", label: "Borrowed Dawn · Toxicity " + c.toxicity });
    if (gm && c.canBypass) steps.push({ step: "bypass", label: "Bypass solved stage", disabled: !!c.pending });
  }
  // The rules let the GM draw one Ritual Twist for a Partial; a matching ward cancels it.
  if (gm && c.ritual && c.work && !c.lost && !c.pending && c.last?.outcome === "partial" && !c.last.twisted)
    steps.push({ step: "mishap", label: "Draw a Ritual Twist" });
  // [BUILT 2026-12-25] Any other challenge: the GM may draw one Twist from the scene deck.
  if (gm && !c.ritual && !c.lost && !c.pending && c.last?.outcome === "partial" && !c.last.twisted)
    steps.push({ step: "twist", label: "Draw a Twist" });
  if (c.last) notes.push(c.last.name + " · " + c.last.outcome + (gm && c.last.trouble ? " · " + c.last.trouble : ""));
  const rows = [];
  if (c.difficulties) rows.push({ label: "Difficulties", value: c.difficulties });
  else if (!c.won && !c.lost) rows.push({ label: "Difficulties", value: "Hidden until the first attempt" });
  if (c.gm?.hint) rows.push({ label: "GM hint", value: c.gm.hint, gm: true });
  if (c.gm?.trouble) rows.push({ label: "Trouble", value: c.gm.trouble, gm: true });
  const over = c.won || c.lost;
  return {
    ...(gm ? gmControls(c.adjust ?? 0, !!c.pending || over,
      over ? "Close the card." : c.work ? "Close this challenge. The working is interrupted." : "Close this challenge.",
      !!c.pending, typeof c.limit !== "number" ? null : {
        value: c.limit, locked: !!c.pending || over || c.limit >= ALLOW_MAX,
        lowerLocked: !!c.pending || over || c.limit <= (c.failures ?? 0),
        tip: c.pending ? "The draw has been made. Settle it first."
          : "Change how many failures this challenge allows. Never below the failures already counted."
      }) : {}),
    kind: "stage", title: c.note,
    meta: "Stage " + c.position + "/" + c.stages.length + " · Failures " + c.failures + "/" + c.limit + " · Tokens " + c.tokens,
    goal: c.won || c.lost ? "" : c.current?.goal ?? "", face: c.face, rows, notes, strong, steps, decisions: []
  };
}

/** The buttons under the stacks. */
export function skillButtons(actor, state, call) {
  const why = playable(actor, call);
  const ready = preview(actor, state, call);
  const picks = livePicks(actor, state);
  if (!call || !call.mine) return { main: null, assist: [] };
  if (call.kind === "free") {
    return { main: { label: "Check", disabled: !!why || !ready.ok,
      tip: why || (ready.ok ? "Nothing is called, so no difficulty is set: draw Fate and the GM says what the total achieves."
        : "Stage a half first.") }, assist: [] };
  }
  if (call.kind === "save") {
    return { main: call.save.phase === "play" ? { label: call.save.check ? "Check" : "Save",
      disabled: !!why || !ready.ok, tip: why || (ready.ok ? "Draw Fate for this save." : "Stage a half first.") } : null,
    assist: [] };
  }
  const c = call.ctx;
  // A hand with nothing playable still attempts on Fate alone, and the tray asks first.
  const empty = !hand(actor).length || !actor.system.focus.value;
  const main = c.canLead ? { label: "Attempt", disabled: empty ? !c.acting : !!why || !ready.ok,
    tip: why || (ready.ok ? "Commit these halves and draw Fate." : empty ? "No card to play: Fate is drawn, and only a Critical succeeds."
      : "Stage a half first.") } : null;
  const assist = c.acting && !c.offered ? c.assist.map(a => ({ id: a.id, label: "Assist " + a.name,
    disabled: !!why || picks.length !== 1 || !ready.ok,
    tip: picks.length === 1 ? "Offer this half to " + a.name + "." : "Stage exactly one half to offer." })) : [];
  return { main, assist };
}

/*
 * **The GM's copy of a running challenge, in any tray.**  [FIXED 2026-12-24]
 *
 * The card used to appear only in a participant's tray, on the skill side. A GM whose tray showed
 * anybody else, or the combat side, had no X, and with the board's Manage strip gone there was no
 * other way to end the challenge. This copy is read through the first participant and keeps only
 * what is the GM's: the facts, the modifier, the X, Bypass and a Ritual Twist after a Partial.
 */
export function gmChallenge() {
  if (!game.user.isGM) return null;
  const run = staged();
  const lens = run && game.actors.get(run.who[0]);
  if (!lens) return null;
  const card = challengeCard(lens, { kind: "stage", run, ctx: stageContext(lens, run) });
  const names = run.who.map(id => game.actors.get(id)?.name).filter(Boolean).join(", ");
  return { ...card,
    meta: card.meta.replace(/ · Tokens \d+$/, ""),
    steps: card.steps.filter(s => s.step === "bypass" || s.step === "mishap" || s.step === "twist"),
    notes: ["Taking part: " + names + ".",
      ...(run.last ? [run.last.name + " · " + run.last.outcome] : [])] };
}
