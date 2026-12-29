/**
 * **The creation guide: the first three choices a character makes, asked as questions.**
 * [BUILT 2026-12-29]
 *
 * A new character used to meet the level-up pane: two hundred boxes, and the first three a player
 * must take sitting among them as nodes. Those three are not levelling at all, they are who the
 * character is -- *where are you from*, *what did you do*, *which Way did you first walk* -- so
 * they are asked here as three questions, one at a time, with the answers written in the second
 * person and every name in them explained on hover (link-tips.mjs).
 *
 * **Nothing is written until Begin**, as on the pane. Then the three nodes are taken in order by
 * `takeNode`, the same path the pane's Accept uses, so a guide-made character and a pane-made one
 * are the same character. A character who already holds some of the three starts at the first one
 * they lack.
 *
 * It opens by itself when a character is made from the sidebar (`renderContext` *createActor*, see
 * the sheet) and from the sheet's **Begin** button for as long as no Way has been walked.
 */

import { GRAPH, SUCCESSORS, ownedIds, closedIds, canTake, takeNode, wouldCloseIds } from "./graph.mjs";
import { artIn } from "./decks.mjs";
import { esc } from "./chat-result.mjs";
import { grantItems, prose, tipped, tippedNode, tippedTitle, titlesDownstream, leansLine } from "./link-tips.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const isOrigin = node => node?.exclusive === "origin";
const isBackground = node => node?.exclusive === "background";
/** A Way's first step: it follows an occupation and confers a title. */
const isWay = node => !!node?.title && (node.after ?? []).some(id => isBackground(GRAPH.get(id)));

/** The three questions, in the order a life answers them. */
const STEPS = [
  { key: "origin", label: "CARDRPG.Create.Origin", ask: "CARDRPG.Create.OriginAsk", is: isOrigin },
  { key: "background", label: "CARDRPG.Create.Background", ask: "CARDRPG.Create.BackgroundAsk", is: isBackground },
  { key: "way", label: "CARDRPG.Create.Way", ask: "CARDRPG.Create.WayAsk", is: isWay }
];

/** Whether a character still has any of the three to make. */
export function needsCreation(actor) {
  if (actor?.type !== "character") return false;
  const owned = ownedIds(actor);
  return !STEPS.every(step => [...owned].some(id => step.is(GRAPH.get(id))));
}

export class CreationGuide extends HandlebarsApplicationMixin(ApplicationV2) {

  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
    /** The answers so far, by step key: what the character holds, then what is marked. */
    this.picks = {};
    for (const id of ownedIds(actor)) {
      const step = STEPS.find(s => s.is(GRAPH.get(id)));
      if (step) this.picks[step.key] = id;
    }
    this.held = new Set(Object.values(this.picks));
    this.step = Math.max(0, STEPS.findIndex(s => !this.picks[s.key]));
    this.busy = false;
  }

  static #open = new Map();

  static openFor(actor) {
    if (!actor?.isOwner || !needsCreation(actor)) return null;
    let guide = CreationGuide.#open.get(actor.id);
    if (!guide) {
      guide = new CreationGuide(actor, { uniqueId: actor.id });
      CreationGuide.#open.set(actor.id, guide);
    }
    guide.render({ force: true });
    return guide;
  }

  static DEFAULT_OPTIONS = {
    id: "cardrpg-creation-{id}",
    classes: ["cardrpg", "cr-create"],
    position: { width: 860, height: 680 },
    window: { title: "CARDRPG.Create.Title", resizable: true, icon: "fa-solid fa-user-plus" },
    actions: {
      choose: CreationGuide.#onChoose,
      goStep: CreationGuide.#onGoStep,
      back: CreationGuide.#onBack,
      next: CreationGuide.#onNext,
      finish: CreationGuide.#onFinish
    }
  };

  static PARTS = {
    main: { template: "systems/cardrpg/templates/creation.hbs", scrollable: [".cr-create__options"] }
  };

  get title() {
    return `${game.i18n.localize("CARDRPG.Create.Title")} — ${this.actor.name}`;
  }

  /* -------------------------------------------- */

  /** The owned set as it would stand with every answer before `index` taken. */
  #ownedBefore(index) {
    const owned = ownedIds(this.actor);
    for (const step of STEPS.slice(0, index)) if (this.picks[step.key]) owned.add(this.picks[step.key]);
    return owned;
  }

  /** What a step offers, given the answers before it. A held answer is the only one offered. */
  optionsFor(index) {
    const step = STEPS[index];
    const held = this.picks[step.key];
    if (held && this.held.has(held)) return [held];
    const owned = this.#ownedBefore(index);
    const closed = closedIds(owned);
    return [...GRAPH.values()].filter(node => step.is(node) && canTake(node.id, owned, closed, this.actor))
      .map(node => node.id);
  }

  /** A step is reachable once every step before it has an answer. */
  #reachable(index) {
    return STEPS.slice(0, index).every(step => this.picks[step.key]);
  }

  async _prepareContext(options) {
    const step = STEPS[this.step];
    /* [CHANGED 2026-12-29] A step opens on its first answer rather than on an instruction: the
     * player reads one straight away and changes it if they like. */
    this.picks[step.key] ??= this.optionsFor(this.step)[0];
    const picked = this.picks[step.key];
    const options_ = this.optionsFor(this.step).map(id => {
      const node = GRAPH.get(id);
      const art = artIn(node);
      return {
        id, name: node.name ?? id, picked: id === picked,
        sub: node.title ? `${game.i18n.localize("CARDRPG.Level.Title")}: ${node.title}` : node.grants?.knowHow ?? "",
        art: art ? foundry.utils.getRoute(art).replaceAll("'", "%27") : ""
      };
    });
    return {
      ...(await super._prepareContext(options)),
      steps: STEPS.map((s, index) => ({
        index, n: index + 1, label: game.i18n.localize(s.label),
        current: index === this.step, done: !!this.picks[s.key],
        reachable: this.#reachable(index),
        pick: GRAPH.get(this.picks[s.key])?.name ?? ""
      })),
      ask: game.i18n.localize(step.ask),
      options: options_,
      detail: picked ? this.#detail(picked) : "",
      picked: !!picked,
      canBack: this.step > 0,
      last: this.step === STEPS.length - 1,
      busy: this.busy
    };
  }

  /** What an answer means, in full: picture, prose, what it gives, what it opens and what it shuts. */
  #detail(id) {
    const node = GRAPH.get(id);
    const index = STEPS.findIndex(step => step.is(node));
    const art = artIn(node);
    const rows = [];
    if (art) {
      rows.push(`<div class="cr-create__art" role="img" aria-label="${esc(node.name)}" style="background-image: url('${foundry.utils.getRoute(art).replaceAll("'", "%27")}')"></div>`);
    }
    rows.push(`<h3>${esc(node.name ?? id)}</h3>`);
    if (node.title) {
      rows.push(`<p class="cr-create__title">${esc(game.i18n.localize("CARDRPG.Level.Title"))}: `
        + `<strong>${tippedTitle(node.title)}</strong></p>`);
      /* [RULED 2026-12-29] A Way's own title is a name; the Way leans and pays through what follows. */
      rows.push(`<p class="cr-create__cell">${esc(game.i18n.localize("CARDRPG.Level.TitleIsName"))}`
        + `${node.axis ? ` ${esc(leansLine(node))}.` : ""}</p>`);
    }
    if (node.lore) rows.push(`<div class="cr-create__lore">${node.lore.split("\n\n").map(p => `<p>${prose(p)}</p>`).join("")}</div>`);
    const grants = grantItems(node);
    if (grants.length) {
      rows.push(`<h4>${esc(game.i18n.localize("CARDRPG.Create.YouGet"))}</h4><ul class="cr-create__grants">${grants.join("")}</ul>`);
    }
    /* [BUILT 2026-12-29] What this answer opens, and what it shuts for good, as the pane says it. */
    const opens = SUCCESSORS.get(id) ?? [];
    if (opens.length) {
      rows.push(`<p class="cr-create__next">${esc(game.i18n.localize(isOrigin(node)
        ? "CARDRPG.Create.OriginLeads" : "CARDRPG.Level.Opens"))}: ${opens.map(tippedNode).join(", ")}</p>`);
    }
    if (isWay(node)) {
      const { titles, rest } = titlesDownstream(id);
      if (titles.length) {
        rows.push(`<p class="cr-create__next">${esc(game.i18n.localize("CARDRPG.Level.LeadsTo"))}: `
          + `${titles.map(tippedTitle).join(", ")}${rest.length ? ` ${tipped(game.i18n.format("CARDRPG.Level.AndMore",
            { n: rest.length }), rest.map(esc).join(", "))}` : ""}</p>`);
      }
    }
    const shuts = this.held.has(id) ? [] : wouldCloseIds(id, this.#ownedBefore(index));
    if (shuts.length) {
      rows.push(`<p class="cr-create__closes"><strong>${esc(game.i18n.localize("CARDRPG.Level.Closes"))}:</strong> `
        + `${shuts.map(tippedNode).join(", ")}</p>`);
    }
    return rows.join("");
  }

  /* -------------------------------------------- */

  static #onChoose(event, target) {
    const step = STEPS[this.step];
    const id = target.dataset.id;
    if (this.held.has(this.picks[step.key]) || !this.optionsFor(this.step).includes(id)) return;
    if (this.picks[step.key] === id) return;
    this.picks[step.key] = id;
    /* A later answer that no longer follows from this one goes. */
    for (let index = this.step + 1; index < STEPS.length; index++) {
      const later = STEPS[index].key;
      if (this.picks[later] && !this.held.has(this.picks[later]) && !this.optionsFor(index).includes(this.picks[later])) {
        delete this.picks[later];
      }
    }
    this.render();
  }

  static #onGoStep(event, target) {
    const index = Number(target.dataset.step);
    if (!Number.isInteger(index) || !this.#reachable(index)) return;
    this.step = index;
    this.render();
  }

  static #onBack() {
    if (this.step > 0) this.step -= 1;
    this.render();
  }

  static #onNext() {
    if (!this.picks[STEPS[this.step].key] || this.step >= STEPS.length - 1) return;
    this.step += 1;
    this.render();
  }

  /**
   * **Begin: the three nodes, in order, by the pane's own path.** A character's stacks are built
   * by a hook nobody awaits when it is made, and the answers deal cards into them, so Begin waits
   * for the stacks first.
   */
  static async #onFinish() {
    if (this.busy || !STEPS.every(step => this.picks[step.key])) return;
    this.busy = true;
    await this.render();
    try {
      if (!(await decksReady(this.actor))) {
        ui.notifications.warn(game.i18n.localize("CARDRPG.Create.NoDecks"));
        return;
      }
      for (const step of STEPS) {
        const id = this.picks[step.key];
        if (ownedIds(this.actor).has(id)) continue;
        if (!(await takeNode(this.actor, id))) return;
        this.held.add(id);
      }
      ui.notifications.info(game.i18n.format("CARDRPG.Create.Done", { name: this.actor.name }));
      await this.close();
    } finally {
      this.busy = false;
      if (this.rendered) this.render();
    }
  }

  async _preClose(options) {
    CreationGuide.#open.delete(this.actor?.id);
    return super._preClose?.(options);
  }
}

/** Wait for a new character's stacks, which a creation hook builds on the GM's client. */
async function decksReady(actor, tries = 100) {
  for (let i = 0; i < tries; i++) {
    const decks = actor.system?.decks ?? {};
    if (decks.action && decks.skill) return true;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  return false;
}
