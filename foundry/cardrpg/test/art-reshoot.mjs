/**
 * **Pieces a person has failed by eye, for what the gate cannot measure.**
 *
 * The gate measures a picture's layout and its palette. It cannot tell a gilt ring from a black
 * iron one, or a sepia wash from a painterly piece that stays under its saturation ceiling --
 * which fourteen of the fifteen off-style pieces below are not, and `gust` is.
 *
 * **[ADDED 2026-12-10]** The review of the Third Landing shelf found thirty-nine such pieces:
 * fifteen drawn in another hand, and twenty-four items drawn from a MADE OF line that
 * contradicted their own brief (fixed in `materialOf`, art-prompts.mjs, the same day).
 *
 * `art-reshoot.json` holds them, keyed by ledger key. **A mark carries the hash of the picture it
 * was written about**, so it means *this file is wrong* and never *this piece is wrong*:
 *
 * - `--failed` in art-shoot.mjs selects a piece whose mark still matches the file on disk, the
 *   same as one the gate rejects, and prints why.
 * - Redrawing a piece removes its mark, because the mark was about the picture just replaced. The
 *   new one goes through the gate like any other, and through an eye if anyone looks.
 * - A file replaced by hand leaves a mark that no longer matches; it counts for nothing, and the
 *   validator names it so the line gets deleted.
 *
 * The alternative was a list of keys, which is the hand-kept queue this project has written and
 * watched go stale three times. A hash cannot outlive the picture it describes.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const RESHOOT_FILE = path.join(import.meta.dirname, "art-reshoot.json");
export const ART_DIR = path.join(import.meta.dirname, "..", "art");

export const hashOf = file =>
  crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16);

const read = () => fs.existsSync(RESHOOT_FILE)
  ? JSON.parse(fs.readFileSync(RESHOOT_FILE, "utf8"))
  : { about: "", marks: {} };

/** Every mark, live or not: `{ key: { sha256, why } }`. */
export const marks = () => read().marks ?? {};

/**
 * The mark on this piece **if it still describes the file at `target`**, else null. `target`
 * defaults to the piece's place in the art folder; the shooter passes its own, which differs
 * under `--out`.
 */
export function liveMark(key, target = path.join(ART_DIR, `${key}.webp`)) {
  const mark = marks()[key];
  if (!mark || !fs.existsSync(target)) return null;
  return hashOf(target) === mark.sha256 ? mark : null;
}

/** Drop a piece's mark, if it has one. Called when the picture it was about is replaced. */
export function unmark(key) {
  const all = read();
  if (!all.marks?.[key]) return false;
  delete all.marks[key];
  write(all);
  return true;
}

export function write(all) {
  const sorted = Object.fromEntries(Object.entries(all.marks).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(RESHOOT_FILE, `${JSON.stringify({ ...all, marks: sorted }, null, 2)}\n`, "utf8");
}
