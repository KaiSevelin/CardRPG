/**
 * **The slate that carries a rule, read the one way the engine reads it.**  **[RULED 2026-12-27]**
 *
 * A vow, a god's gift or anything else that changes what a card does is a feature slate with a
 * `rule` (`CARDRPG.slateRules`), so the consequence of a card is something the player can see on
 * the sheet and the chat can name. Nothing that settles a card asks which nodes a character owns;
 * it asks here. No imports, so every module can.
 */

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
