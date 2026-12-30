/**
 * **Display copies of the art, for the documents.**  [BUILT 2026-12-30]
 *
 * Every picture in the game is drawn at 1024x1536 or 1536x1024, a quarter of a megabyte or more,
 * and the documents showed them all at that size: a spell row's picture is a 54-pixel square, and
 * the spell catalogue downloaded forty-odd megabytes to draw a few hundred of them. So a page asks
 * for each picture at the width it is shown, and this module makes the copy.
 *
 * The copies live in `rules/img/<width>/<the art's own path>`, beside the pages, and are committed
 * like the pages are: a reader opening the documents from a clone or from GitHub Pages runs
 * nothing. The full-size original is still what a click opens, so nothing is lost but bytes.
 *
 * **When a copy is made.** `rules/img/sources.json` records, for every copy, a hash of the original
 * it was made from. A build remakes a copy only when its original's hash has changed or the copy is
 * missing, so a rebuild with no new art touches nothing, and redrawn art cannot leave a stale copy
 * behind. Copies no page asks for any more are removed. Making one needs ImageMagick's `magick`;
 * without it the build stops and says so, rather than writing pages that point at nothing.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const HERE = import.meta.dirname;
export const ART_DIR = path.join(HERE, "..", "art");
export const SHOWN_DIR = path.join(HERE, "..", "..", "..", "rules", "img");
export const MANIFEST = path.join(SHOWN_DIR, "sources.json");
/* How a page in rules/ reaches the copies; the reference pages and the front door rewrite it. */
export const SHOWN_HREF = "img";

/*
 * The widths, in pixels, each about twice the width the stylesheet shows the picture at, so it is
 * sharp on a high-density screen. A wide plate also offers its original, which such a screen
 * takes instead (see the `srcset` in book.mjs).
 */
export const WIDTHS = {
  wide: 800,    // a wide plate, the width of the column
  map: 1400,    // the map on the page; the dialog opens the original
  small: 360,   // a picture floated beside the text
  thumb: 180    // a table row's square, a title's, a strip's and a diagram's token
};
const QUALITY = 78;

const WANTED = new Map();

/** The href of `rel` (a path under art/) at a role's width, and a note that a page wants it. */
export function shown(rel, role) {
  const width = WIDTHS[role];
  if (!width) throw new Error(`no display width called "${role}"`);
  const key = `${width}/${rel}`;
  WANTED.set(key, rel);
  return `${SHOWN_HREF}/${key}`;
}

export const sourceHash = rel =>
  crypto.createHash("sha1").update(fs.readFileSync(path.join(ART_DIR, rel))).digest("hex");

export const readManifest = () =>
  fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};

/** Every file under rules/img but the manifest, as keys like `180/items/rope.webp`. */
export function shownFiles(dir = SHOWN_DIR, base = "") {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory()
    ? shownFiles(path.join(dir, e.name), `${base}${e.name}/`)
    : (base || e.name !== "sources.json") ? [`${base}${e.name}`] : []);
}

/**
 * Make what the pages built in this run asked for, and drop what they did not. Returns the counts.
 */
export function refreshShown() {
  const before = readManifest();
  const after = {};
  let made = 0, kept = 0, removed = 0;
  for (const key of [...WANTED.keys()].sort()) {
    const rel = WANTED.get(key);
    const hash = sourceHash(rel);
    const out = path.join(SHOWN_DIR, key);
    after[key] = hash;
    if (before[key] === hash && fs.existsSync(out)) { kept++; continue; }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    try {
      execFileSync("magick", [path.join(ART_DIR, rel), "-resize", `${key.split("/")[0]}x>`, "-strip",
        "-quality", String(QUALITY), "-define", "webp:method=6", out], { stdio: "pipe" });
    } catch (err) {
      throw new Error(`could not make the display copy ${key}: ${err.code === "ENOENT"
        ? "ImageMagick's magick is not on the PATH" : String(err.stderr || err.message).trim()}`);
    }
    made++;
  }
  for (const key of shownFiles()) {
    if (after[key]) continue;
    fs.unlinkSync(path.join(SHOWN_DIR, key));
    removed++;
  }
  /* And the folders that emptied. */
  const prune = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }))
      if (e.isDirectory()) prune(path.join(dir, e.name));
    if (dir !== SHOWN_DIR && !fs.readdirSync(dir).length) fs.rmdirSync(dir);
  };
  if (fs.existsSync(SHOWN_DIR)) prune(SHOWN_DIR);
  const text = JSON.stringify(after, null, 1) + "\n";
  if (!fs.existsSync(MANIFEST) || fs.readFileSync(MANIFEST, "utf8") !== text) {
    fs.mkdirSync(SHOWN_DIR, { recursive: true });
    fs.writeFileSync(MANIFEST, text, "utf8");
  }
  return { made, kept, removed, total: WANTED.size };
}
