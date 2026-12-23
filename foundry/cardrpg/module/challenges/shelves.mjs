/**
 * **The challenge library, shelved.**  **[BUILT 2026-12-21]**
 *
 * The Table Board lists challenges on three shelves:
 *
 * - **Prepared** -- the GM's own challenges, in the folders they keep in the Items tab, followed
 *   by the worked examples the system ships (*Convince Captain Aldric* and the rest).
 * - **Common** -- the generic challenges a GM reaches for mid-session, in the system's folders.
 * - **Rituals** -- every recipe, the GM's own and the system's.
 *
 * A compendium challenge says where it belongs in its `shelf` flag, which is also what the pack
 * builder turns into compendium folders. A world challenge goes by what it is and where the GM
 * filed it. No Foundry here, so the sorting is tested in node.
 */
import { SHELVES, COMMON_FOLDERS } from "../content/challenges.mjs";

/** The folder the shipped prepared challenges sit in, under the GM's own. */
export const EXAMPLES = "Card RPG examples";

const DEFAULT_OPEN = { Prepared: true, Common: true, Rituals: false };

/** "No failures allowed", "1 failure allowed", "3 failures allowed", or uncounted. */
export function failuresLabel(allowed, unlimited = false) {
  if (unlimited) return "failures uncounted";
  const n = Number(allowed) || 0;
  return n === 0 ? "no failures allowed" : n === 1 ? "1 failure allowed" : n + " failures allowed";
}

/** Where one challenge goes: its shelf, and its folder on that shelf (null for none). */
export function placeOf({ pack, shelf, ritual, path }) {
  if (pack) {
    const [top, sub] = String(shelf ?? "").split("/");
    const where = SHELVES.includes(top) ? top : ritual ? "Rituals" : "Prepared";
    return { shelf: where, folder: sub || (where === "Prepared" ? EXAMPLES : null) };
  }
  return { shelf: ritual ? "Rituals" : "Prepared", folder: path?.length ? path.join(" › ") : null };
}

/**
 * Shelve the entries: `{ uuid, name, ritual, pack, shelf, path, ...row }`, where `path` is the
 * world folder's names from the top down. Returns the shelves that hold anything, each with its
 * groups -- the loose challenges first (label null), then each folder -- and whether it is open:
 * `open[key]` if the GM has toggled it, otherwise the shelf's default, and always open when it
 * holds the challenge in focus.
 */
export function shelve(entries, { open = {}, focus = null } = {}) {
  const shelves = new Map(SHELVES.map(key => [key, { key, label: key, groups: new Map(), count: 0, own: 0 }]));
  for (const entry of entries) {
    const { shelf, folder } = placeOf(entry);
    const into = shelves.get(shelf);
    const key = shelf + "/" + (folder ?? "");
    if (!into.groups.has(key)) into.groups.set(key, { key, label: folder, items: [], focus: false });
    const group = into.groups.get(key);
    group.items.push(entry);
    group.focus ||= !!focus && entry.uuid === focus;
    into.count++;
    if (!entry.pack) into.own++;
  }
  const rank = (shelf, label) => label === null ? -2 : label === EXAMPLES ? 1e6
    : shelf === "Common" && COMMON_FOLDERS.includes(label) ? COMMON_FOLDERS.indexOf(label) : -1;
  return [...shelves.values()].filter(s => s.count).map(s => {
    const groups = [...s.groups.values()]
      .sort((a, b) => (rank(s.key, a.label) - rank(s.key, b.label)) || String(a.label).localeCompare(String(b.label)))
      .map(g => ({ ...g, open: g.label === null || g.focus || !!open[g.key],
        items: g.items.sort((a, b) => a.name.localeCompare(b.name)) }));
    const focused = groups.some(g => g.focus);
    return { key: s.key, label: s.label, count: s.count, own: s.own, groups,
      open: focused || (open[s.key] ?? DEFAULT_OPEN[s.key]) };
  });
}

/**
 * **What a challenge tests, as two or three approaches.**  [BUILT 2026-12-23]
 *
 * Read off the opposition its stages draw from: every card counts each approach it prints once,
 * and once more for the approach it is easiest by, which is the one the card is about. What
 * scores at least half the best is in the profile, best first, and never more than three. `decks`
 * is one list of printed difficulties (`{might: 3, ...}`) for each stage.
 */
export function approachProfile(decks, order = []) {
  const score = new Map();
  for (const cards of decks) for (const printed of cards ?? []) {
    const entries = Object.entries(printed ?? {}).filter(([, dc]) => Number.isSafeInteger(dc));
    if (!entries.length) continue;
    const low = Math.min(...entries.map(([, dc]) => dc));
    for (const [a, dc] of entries) score.set(a, (score.get(a) ?? 0) + 1 + Number(dc === low));
  }
  const best = Math.max(0, ...score.values());
  const rank = a => (order.includes(a) ? order.indexOf(a) : order.length);
  return [...score].filter(([, s]) => s * 2 >= best).sort((x, y) => (y[1] - x[1]) || (rank(x[0]) - rank(y[0])))
    .slice(0, 3).map(([a]) => a);
}

/** A ready-made check or save's difficulties: the first approach at normal − 2, then − 1, then normal. */
export function priced(approaches, normal) {
  return Object.fromEntries(approaches.map((a, i) => [a, Math.max(1, normal - 2 + i)]));
}
