/**
 * **The slate that carries a rule, read the one way the engine reads it.**  **[RULED 2026-12-27]**
 *
 * A vow, a god's gift or anything else that changes what a card does is a feature slate with a
 * `rule` (`CARDRPG.slateRules`), so the consequence of a card is something the player can see on
 * the sheet and the chat can name. Nothing that settles a card asks which nodes a character owns;
 * it asks here. No imports, so every module can.
 */

/**
 * **What a vow's slates are called**, said once because the sheet and the art shelf both need it:
 * `projectedSlatesOf` names the slate it keeps and `art.mjs` commissions its picture by the same
 * name, so the two cannot drift.
 */
export const obedienceSlateName = node => `${node.title ?? node.name}'s Obedience`;
export const giftSlateName = node => node.giftName ?? `${node.title ?? node.name}'s Gift`;

/** The feature slate on this actor that carries `rule`, or null. */
export function ruleSlate(actor, rule) {
  for (const item of actor?.items ?? []) {
    if (item?.type === "feature" && item.system?.rule === rule) return item;
  }
  return null;
}

/** Whether this actor holds a slate carrying `rule`. */
export function hasRule(actor, rule) {
  return !!ruleSlate(actor, rule);
}
