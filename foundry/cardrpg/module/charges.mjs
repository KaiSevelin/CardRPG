/**
 * **Charges: how many times a trigger fires, and what gives them back.**  **[BUILT 2026-12-02]**
 *
 * This is a file of its own for a dependency reason rather than a size one. **Spending** a charge
 * happens in the trigger runner, which needs the resolver to run a step at all. **Giving them
 * back** happens at the end of a fight and at a rest -- and the routine that rests lives under
 * `decks/`, which this project deliberately stopped pointing at the resolver (one deferred
 * `import()` was still a cycle, and it was dug out). A counter the runner, the combat hook and the
 * rest all have to read would have put that cycle straight back.
 *
 * So the arithmetic and the two writes live here, and **this file imports nothing at all.** That
 * is not tidiness: it is what lets the data model read the same `chargesLeft` the runner gates on,
 * which is the one thing that must not drift. A slate printing *2 left* while the runner refuses
 * to fire is worse than either number alone.
 */

/**
 * **What is left on one row**, or `null` for a row nobody is counting.
 *
 * `null` rather than `Infinity`, because the two cases read differently everywhere they are used:
 * a row with no `max` fires whenever its moment comes round and has nothing to show on the slate,
 * which is most rows.
 */
export function chargesLeft(trigger) {
  const max = trigger?.charges?.max;
  if (!max) return null;
  return Math.max(0, max - (trigger.charges.spent ?? 0));
}

/** May this row fire? Uncounted rows always may. */
export function hasCharge(trigger) {
  const left = chargesLeft(trigger);
  return left === null || left > 0;
}

/**
 * **One charge off the row that just fired.**
 *
 * The **whole list** is written rather than the one path `system.triggers.3.charges.spent`,
 * because Foundry replaces an `ArrayField` whole: a path into an index is not an update it
 * applies, and handing it one is a write that reports success and changes nothing.
 *
 * And the list is re-read from the document on every call, so two rows firing at the same moment
 * take one charge each instead of the second overwriting what the first spent.
 */
export async function spendCharge(slate, index) {
  if (!slate?.update) return false;
  if (chargesLeft(slate.system?.triggers?.[index]) === null) return false;
  const list = slate.toObject().system?.triggers ?? [];
  const row = list[index];
  if (!row?.charges?.max) return false;
  row.charges.spent = Math.min(row.charges.max, (row.charges.spent ?? 0) + 1);
  await slate.update({ "system.triggers": list });
  return true;
}

/**
 * **The charges a boundary gives back**, and the caller says which boundaries those are.
 *
 * Which is the same division of labour as the `drained` sweep that sits beside each of the two
 * callers: the end of a fight gives back what said `combat`, a short rest gives back what said
 * `shortRest`, and a long rest gives back both, **because a night contains an hour**.
 *
 * A row whose `per` is blank is in nobody's list, and that is what makes `{ max: 3, per: "" }`
 * mean *three charges, and then it is an ordinary sword*.
 *
 * Returns the slates that got something back, so the routine that rests can say so -- it already
 * names what a rest woke, and a wand coming back is the same piece of news.
 */
export async function rechargeTriggers(actor, boundaries) {
  const want = new Set((boundaries ?? []).filter(Boolean));
  const back = [];
  if (!want.size) return back;
  for (const slate of actor?.items ?? []) {
    const rows = slate.system?.triggers ?? [];
    const spent = row => row.charges?.max && want.has(row.charges.per)
      && (row.charges.spent ?? 0) > 0;
    if (!rows.some(spent)) continue;
    const list = slate.toObject().system?.triggers ?? [];
    for (const row of list) {
      if (row.charges?.max && want.has(row.charges.per)) row.charges.spent = 0;
    }
    await slate.update({ "system.triggers": list });
    back.push(slate.name);
  }
  return back;
}
