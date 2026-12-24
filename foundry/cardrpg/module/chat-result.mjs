/**
 * **A result, said first.**  [BUILT 2026-12-24]
 *
 * Reported from the table with a save's line as the example: *Starter Warrior · Falling rocks ·
 * agility 2 vs 3 · crit · Clear*. Every piece is there and the one that matters is last, in the
 * same type as the arithmetic. A chat card for a save, a check or an attack now leads with the
 * outcome in large type and a colour, then the one figure a player acts on (the damage, the
 * effect), and keeps the working underneath in small type for anyone auditing it.
 *
 * **And the Fate card on the board says it too.** The message carries the id of the Fate card that
 * settled it, and fateshow.mjs writes the outcome onto that card if it is still on the screen. A
 * card in the middle of the screen with a `−2` on it is a number; with *Saved* on it, it is news.
 */

import { CARDRPG } from "./config.mjs";

const esc = value => foundry.utils.escapeHTML(String(value ?? ""));

/** How each outcome reads, as a tone the stylesheet colours. */
export const TONES = Object.freeze({
  critical: "great", success: "good", victory: "good", hit: "good", bypass: "good",
  partial: "mixed", short: "mixed", total: "plain",
  fail: "bad", miss: "bad"
});

/**
 * The card's HTML. `outcome` is the big word, `headline` the figure under it, `who` and `title`
 * say whose and what for, `lines` are the working and `notes` anything the table still has to do.
 * Every field is text and is escaped here; `lines` may also hold pre-built HTML as `{ html }`.
 */
export function resultHtml({ outcome, tone = "plain", title = "", who = "", headline = "", lines = [], notes = [], workHtml = "" }) {
  const line = l => (l && typeof l === "object" && "html" in l) ? l.html : esc(l);
  return `<div class="cardrpg cr-result cr-result--${esc(tone)}">`
    + `<div class="cr-result__head"><span class="cr-result__outcome">${esc(outcome)}</span>`
    + (title ? `<span class="cr-result__title">${esc(title)}</span>` : "") + `</div>`
    + (headline ? `<div class="cr-result__headline">${esc(headline)}</div>` : "")
    + (who ? `<div class="cr-result__who">${esc(who)}</div>` : "")
    + (lines.length || workHtml ? `<div class="cr-result__work">${lines.filter(Boolean).map(l => `<p>${line(l)}</p>`).join("")}${workHtml}</div>` : "")
    + notes.filter(Boolean).map(n => `<p class="cr-result__note">${line(n)}</p>`).join("")
    + `</div>`;
}

/**
 * Post a result card. `fate` is the draw's `used` card (or its id), so the reveal can mark it;
 * `badge` is the short text for the card on the board, the outcome word by default.
 */
export function postResult(data, { fate = null, actor = null, badge = "" } = {}) {
  const used = typeof fate === "string" ? fate : fate?.id ?? null;
  return ChatMessage.create({
    ...(actor ? { speaker: ChatMessage.getSpeaker({ actor }) } : {}),
    /* A speaker already names them above the card, so the name is not said twice. */
    content: resultHtml(actor ? { ...data, who: "" } : data),
    flags: { cardrpg: { result: { fate: used, label: data.outcome,
      detail: badge || data.headline || "", tone: data.tone ?? "plain" } } }
  });
}

/** What the Fate card was, in a word: *Critical*, *Miss*, *Wild* or its signed swing. */
export function fateWord(fate) {
  const special = fate?.special || fate?.used?.system?.special || "";
  if (special) return game.i18n.localize(CARDRPG.fateSpecials[special]?.label ?? special);
  const swing = Number(fate?.swing ?? 0);
  return swing > 0 ? "+" + swing : swing < 0 ? "\u2212" + -swing : "\u00b10";
}
