/**
 * Render the player's handbook as a page to read on a screen.
 *
 * Run with: node test/book.mjs
 *
 * **Why a renderer of our own rather than a markdown library.** The handbook uses a closed set of
 * constructs, counted rather than guessed: headings h1 to h4, pipe tables, bullet and numbered
 * lists, horizontal rules, bold, italic, and paragraphs soft-wrapped at a hundred columns. No
 * links, no code spans, no entities, no raw HTML but the generated-chapter markers. Sixty lines
 * cover all of it exactly, which is cheaper than a dependency and means the page can do the two
 * things a general renderer could not do at all:
 *
 *   - **put the art on the rows**, because `art.mjs` already names every file after the content it
 *     belongs to, so a row that says *Arming Sword* can be given `items/arming-sword.webp` without
 *     anybody writing a caption anywhere;
 *   - **use the game's own icons**, because the six verbs and six approaches carry icon names in
 *     config and those are the filenames in `icons/`, so the page can show the real artwork where
 *     the markdown shows an emoji stand-in.
 *
 * **The markdown stays the only source.** This reads it and writes beside it; it never edits it.
 * The generated chapters are found by the markers that are already in the file, so the page gets a
 * hook on each one (`div.reference`) without the markdown growing a single tag of its own.
 *
 * **The art is referenced where it lives** rather than copied. It is 154MB across 622 files, which
 * is right for reading the page out of the repository and wrong for sending to somebody. A bundle
 * for sharing wants downscaled copies, and that is a separate job from this one.
 */
import fs from "node:fs";
import path from "node:path";
import { CARDRPG } from "../module/config.mjs";
import { SHELVES, MAPS, slug, DELIVERY } from "../module/art.mjs";
import { PLATES, plateNamed } from "./plates.mjs";
import { renderDiagram } from "./diagrams.mjs";
import { SCREENS, screenNamed } from "./screens.mjs";
import { shown, refreshShown } from "./shown.mjs";

const HERE = import.meta.dirname;
const REPO = path.join(HERE, "..", "..", "..");
const MD = path.join(REPO, "rules", "players-handbook.md");
const OUT = path.join(REPO, "rules", "players-handbook.html");
/*
 * **And the front door.**  [BUILT 2026-11-15] GitHub Pages serves this repository at its root, and
 * the root held nothing -- so the one URL anybody would type or paste, the one without a path on
 * it, was a 404, and the handbook could only be reached by somebody who already knew the filename.
 *
 * Generated here rather than written by hand, so the chapter count on it is the count of the page
 * it links to. A landing page with a stale number on it is worse than no number.
 */
const FRONT = path.join(REPO, "index.html");
const ART_DIR = path.join(HERE, "..", "art");
const ICON_DIR = path.join(HERE, "..", "icons");
/* How the page reaches the art from where it is written. */
const ART_HREF = "../foundry/cardrpg/art";
/* The handbook's screenshots, taken by the live suite (`--shotset=handbook`) and kept beside it. */
const SCREEN_DIR = path.join(REPO, "rules", "screens");
const SCREEN_HREF = "screens";

/* -------------------------------------------- */
/*  The game's own icons                        */
/* -------------------------------------------- */

/**
 * One icon, inlined.
 *
 * Inlined rather than linked so the glyph takes its colour from the text around it, which is what
 * makes it work in both the light and the dark theme without a second copy of the file. The
 * sources are game-icons.net SVGs with a viewBox and no fill, so one `fill` on the root is enough
 * for every path inside to follow.
 */
function icon(name) {
  const file = path.join(ICON_DIR, `${name}.svg`);
  if (!fs.existsSync(file)) return "";
  return fs.readFileSync(file, "utf8").trim()
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace("<svg ", '<svg class="glyph" fill="currentColor" aria-hidden="true" focusable="false" ');
}

/**
 * **The emoji in the two vocabulary tables, swapped for the artwork they stand in for.**
 *
 * Keyed off config rather than off the glyphs: `CARDRPG.verbs.use.icon` is `potion-ball` and
 * `icons/potion-ball.svg` is the file, so a verb renamed or re-iconed in config moves here with
 * no second list to update. The markdown keeps its emoji, which is right for reading it as text.
 */
const GLYPHS = new Map();
for (const [, table] of [["verbs", CARDRPG.verbs], ["approaches", CARDRPG.approaches]]) {
  for (const [key, cfg] of Object.entries(table)) {
    if (!cfg.icon) continue;
    /* The label in the handbook is the capitalised key: Strike, Might, Presence. */
    GLYPHS.set(`${key[0].toUpperCase()}${key.slice(1)}`, cfg.icon);
  }
}

/* -------------------------------------------- */
/*  The art, by the name on the row             */
/* -------------------------------------------- */

/**
 * Which shelves a chapter may take art from.
 *
 * Names are not unique across the whole game: *Hold the Line* is a card and an intent, and
 * *Turn Aside* is a card and a formula. Scoping the lookup to the shelves a chapter is actually
 * about is what keeps the action table from showing a monster's picture.
 */
const SHELVES_FOR = {
  /* A reaction spell appears in the action chapter and is filed with the spells, because the
   * Mind and Faith pools ARE the spell shelves: Turn Aside, The Mirror, Bear It for Them. */
  actions: ["cards/", "signatures/", "spells/mind", "spells/faith"],
  items: ["items"],
  features: ["features"],
  /* A Signature spell is filed with the signatures, not with the spells: one per school and
   * one per god, twenty of the hundred and forty, and they were the twenty with no picture. */
  spells: ["spells/", "signatures/mind", "signatures/faith"],
  /* Both decks now, since the general twists were commissioned on 2026-11-09 and this still
   * only looked at the ritual shelf. */
  twists: ["cards/twist", "cards/ritual"],
  creeds: [],
  /* [2026-12-30] Four pages whose every picture was already drawn and never shown: the origins and
   * the trades are graph nodes, the titles are graph nodes, and the conditions are their own shelf. */
  origins: ["nodes/origin"],
  occupations: ["nodes/background"],
  titles: ["nodes/title"],
  conditions: ["conditions"]
};

/*
 * **A chapter whose tables are not all about its pictures.** The titles page opens on the seven
 * axes and the four first-step names, and neither is a title with a picture, so a blank row there
 * is not a missing piece. Its pictures go on the paragraphs instead, one per title (`leadArt`).
 */
const LOOSE = new Set(["titles"]);

function artIndex(prefixes) {
  const index = new Map();
  for (const shelf of SHELVES) {
    if (!prefixes.some(p => shelf.key.startsWith(p))) continue;
    for (const entry of shelf.list ?? []) {
      if (index.has(entry.name)) continue;
      const rel = `${shelf.dir}/${slug(entry.name)}.${DELIVERY.format}`;
      if (fs.existsSync(path.join(ART_DIR, rel))) index.set(entry.name, rel);
    }
  }
  return index;
}

const ART = Object.fromEntries(
  Object.entries(SHELVES_FOR).map(([chapter, prefixes]) => [chapter, artIndex(prefixes)]));

/* -------------------------------------------- */
/*  Markdown, the subset this document uses     */
/* -------------------------------------------- */

const escape = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Local links and emphasis. */
const inline = s => escape(s)
  .replace(/\[([^\[\]]+)\]\(reference\/([a-z-]+)\.md\)/g, '<a href="reference/$2.html">$1</a>')
  .replace(/\[([^\[\]]+)\]\((#[a-z0-9][a-z0-9-]*)\)/g, '<a href="$2">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");

const anchor = s => slug(s.replace(/\*\*/g, ""));

/**
 * A table.
 *
 * Several of the handbook's tables have a deliberately empty header row, because the first column
 * is the label and a heading over it would say nothing: the Sides, the languages, the quick
 * reference. Those get no `thead` at all rather than an empty one, so no reader and no screen
 * reader is told there is a header there.
 */
/**
 * **Rows that went out without their picture**, collected as the page is built.
 *
 * [FOUND 2026-11-09] Twenty spells rendered blank, one per school and one per god, because a
 * Signature spell is filed on the signatures shelf rather than the spells shelf and the lookup
 * only looked at `spells/`. Every file was on disk and the art brief read 622 of 622 drawn, so
 * nothing upstream was wrong and nothing upstream could have noticed: the loss was entirely in
 * the asking. A reader found it, which is the expensive way.
 *
 * So the builder now says what it could not place, and the suite reads it. A chapter with an art
 * index is a chapter where a blank row is a bug rather than a gap.
 */
const MISSED = [];

/*
 * **What the pages asked for and could not show yet**, which is the commission rather than a
 * fault: a plate or a screenshot is placed by its marker before it is drawn, and fills in when the
 * file arrives. Collected so the build can say how many are waiting, and so the suite can tell a
 * marker that names something real from one that names nothing (that one throws).
 */
const PLACED = { plates: [], awaiting: [], diagrams: [], screens: [], screensAwaiting: [], art: 0 };

/* -------------------------------------------- */
/*  The map                                     */
/* -------------------------------------------- */

/**
 * **A map, from a marker in the markdown.**
 *
 * **[BUILT 2026-11-11]** The handbook's one picture that is not a row. It is declared the same way
 * the generated chapters are, with a comment the markdown reader ignores and this renderer reads,
 * so the source file stays plain text with no tag of its own.
 *
 * The name in the marker is looked up in `MAPS`, which means a map that is not declared cannot be
 * put on the page, and a map renamed in one place is a build error rather than a broken image.
 *
 * **Why two files.** The continent is 3504 pixels across and unreadable at the width of a column,
 * so the page shows it small and opens it at its own size in a dialog you scroll. The page's `img`
 * is a display copy (`shown.mjs`) and the dialog's is the original. [2026-12-30] Both used to be
 * the original, on the reasoning that the reader has made the download by the time they click; but
 * most readers never click, and paid three megabytes for a picture shown at a column's width. The
 * copy is kept in step by the build, which is what made a second file affordable.
 *
 * Without script the figure is still a link straight to the image, which is the whole of what the
 * dialog does, more slowly.
 */
function mapFigure(name) {
  const declared = MAPS.find(m => m.name === name);
  if (!declared) throw new Error(`the handbook asks for a map named "${name}", which MAPS has not got`);
  const href = `${ART_HREF}/maps/${slug(name)}.${DELIVERY.format}`;
  const id = `map-${slug(name)}`;
  return `<figure class="map">
<a class="map__open" href="${href}" data-map="${id}" aria-label="Open ${escape(name)} at full size">`
    + `<img src="${shown(`maps/${slug(name)}.${DELIVERY.format}`, "map")}" alt="" loading="lazy" decoding="async"></a>
<figcaption>${inline(name)}. Open it to read the names.</figcaption>
<dialog id="${id}" class="mapview" aria-label="${escape(name)}">
<form method="dialog"><button class="mapview__close" aria-label="Close the map">&times;</button></form>
<div class="mapview__scroll"><img src="${href}" alt="${escape(declared.blurb)}" loading="lazy" decoding="async"></div>
</dialog>
</figure>`;
}

/* -------------------------------------------- */
/*  Plates, borrowed art, diagrams, screens     */
/* -------------------------------------------- */

const exists = rel => fs.existsSync(path.join(ART_DIR, rel));

/**
 * A small picture floated beside the text, which is what every borrowed card plate is, with its
 * name under it [2026-12-30]: a card's picture beside a paragraph about somewhere else is a
 * puzzle without one.
 */
function sidePlate(rel, name) {
  const url = `${ART_HREF}/${rel}`;
  PLACED.art++;
  return `<figure class="plate-side"><a class="art__open plate" data-name="${escape(name)}" href="${url}" aria-label="View ${escape(name)}">`
    + `<img width="160" height="240" loading="lazy" src="${shown(rel, "small")}" alt="${escape(name)}"></a>`
    + `<figcaption>${inline(name)}</figcaption></figure>`;
}

/**
 * **A plate, from `<!-- plate: Name -->`.** Wide plates run the width of the column with their name
 * under them; tall ones float beside the paragraph. Not drawn yet, a plate shows the borrowed
 * picture it `stand`s on if it has one, and otherwise nothing at all.
 */
/* How wide a wide plate is shown: the column's measure, or the screen on a narrow one. */
const PLATE_SIZES = "(min-width: 40rem) 38rem, 100vw";

function plateFigure(name) {
  const plate = plateNamed(name);
  if (!plate) throw new Error(`a page asks for a plate named "${name}", which PLATES has not got`);
  PLACED.plates.push(name);
  if (!exists(plate.file)) {
    PLACED.awaiting.push(name);
    return plate.stand ? sidePlate(`${plate.stand[0]}.${DELIVERY.format}`, plate.stand[1]) : "";
  }
  const url = `${ART_HREF}/${plate.file}`;
  const [w, h] = plate.size.split("x");
  /* A wide plate fills the column, so a high-density screen is offered the original. */
  const src = plate.shape === "wide"
    ? `src="${shown(plate.file, "wide")}" srcset="${shown(plate.file, "wide")} 800w, ${url} ${w}w" sizes="${PLATE_SIZES}"`
    : `src="${shown(plate.file, "small")}"`;
  return `<figure class="plate-${plate.shape}"><a class="art__open" href="${url}" data-name="${escape(name)}"`
    + ` aria-label="Open the picture: ${escape(name)}"><img ${src} width="${w}" height="${h}" alt=""`
    + ` loading="lazy" decoding="async"></a><figcaption><strong>${inline(name)}</strong>`
    + `${plate.caption ? `, ${inline(plate.caption)}` : ""}</figcaption></figure>`;
}

/**
 * **A picture the game already has, from `<!-- art: shelf: Name -->`.** One name is a plate beside
 * the text; several are a strip of them in a row, each with its name, which is how the fate deck
 * and the eight minor gods are shown. A name the shelf has not got throws, and so does a picture
 * that is not drawn: this marker is for art that exists.
 */
function artMarker(spec) {
  const [, key, names] = /^([^:]+):\s*(.+)$/.exec(spec) ?? [];
  const shelf = SHELVES.find(s => s.key === key?.trim());
  if (!shelf) throw new Error(`a page asks for art from a shelf "${key}", which SHELVES has not got`);
  const picks = names.split(",").map(n => n.trim()).map(n => {
    const entry = shelf.list.find(e => e.name === n);
    if (!entry) throw new Error(`a page asks for "${n}" from ${shelf.key}, which is not on it`);
    const rel = `${shelf.dir}/${slug(n)}.${DELIVERY.format}`;
    if (!exists(rel)) throw new Error(`a page asks for "${n}" from ${shelf.key}, and ${rel} is not drawn`);
    return [rel, n];
  });
  if (picks.length === 1) return sidePlate(...picks[0]);
  PLACED.art += picks.length;
  return `<div class="strip${shelf.kind === "token" ? " strip--tokens" : ""}">` + picks.map(([rel, n]) =>
    `<figure><a class="art__open" href="${ART_HREF}/${rel}" data-name="${escape(n)}" aria-label="Open the picture for ${escape(n)}">`
    + `<img src="${shown(rel, "thumb")}" alt="" loading="lazy" decoding="async"></a><figcaption>${inline(n)}</figcaption></figure>`)
    .join("") + "</div>";
}

/**
 * **A screenshot of the game, from `<!-- screen: name -->`**, with numbered callouts over it.
 *
 * The live suite takes the picture and measures where each callout's element sits in it, and
 * writes both into `rules/screens/`; `test/screens.mjs` holds what each number says. So the
 * markers are placed by the browser that took the shot rather than by an eye, and a reworded tray
 * moves them by itself the next time the set is taken.
 */
function screenFigure(name) {
  const screen = screenNamed(name);
  if (!screen) throw new Error(`a page asks for a screen named "${name}", which SCREENS has not got`);
  PLACED.screens.push(name);
  const index = path.join(SCREEN_DIR, "screens.json");
  const taken = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, "utf8"))[name] : null;
  if (!taken || !fs.existsSync(path.join(SCREEN_DIR, taken.file))) {
    PLACED.screensAwaiting.push(name);
    return "";
  }
  const pins = taken.callouts.map(c => `<span class="screen__pin" style="left:${c.x}%;top:${c.y}%">${c.n}</span>`).join("");
  const keys = screen.callouts.map(c => `<li>${inline(c.label)}</li>`).join("");
  return `<figure class="screen"><div class="screen__shot">`
    + `<img src="${SCREEN_HREF}/${taken.file}" width="${taken.width}" height="${taken.height}" alt="${escape(screen.alt)}" loading="lazy" decoding="async">`
    + `${pins}</div><figcaption>${inline(screen.caption)}${keys ? `<ol>${keys}</ol>` : ""}</figcaption></figure>`;
}

/**
 * **The picture beside a title's own paragraph.** The titles page is prose, one paragraph a
 * title, and each opens `**Name** -- ***Signature***`. The name is the art's name, so the
 * paragraph carries its picture the way a row does.
 */
function leadArt(text, chapter) {
  if (!chapter || !ART[chapter]?.size) return null;
  const lead = /^\*\*([^*]+)\*\* -- /.exec(text);
  const art = lead && ART[chapter].get(lead[1]);
  if (!art) return null;
  const name = lead[1];
  return `<p class="led"><a class="art__open" href="${ART_HREF}/${art}" data-name="${escape(name)}"`
    + ` aria-label="Open the picture for ${escape(name)}"><img src="${shown(art, "thumb")}" alt="" loading="lazy" decoding="async"></a>`
    + `${inline(text)}</p>`;
}

function table(rows, chapter) {
  const cells = row => row.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  const head = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  const out = ['<div class="scroller"><table>'];
  if (head.some(Boolean)) {
    out.push("<thead><tr>" + head.map(c => `<th>${inline(c)}</th>`).join("") + "</tr></thead>");
  }
  out.push("<tbody>");
  for (const row of body) {
    const name = row[0]?.replace(/\*\*/g, "");
    const art = chapter && ART[chapter]?.get(name);
    if (chapter && !art && ART[chapter]?.size && !LOOSE.has(chapter)) MISSED.push(`${chapter}/${name}`);
    /*
     * **The thumbnail opens the picture.**  **[BUILT 2026-11-12]**
     *
     * It is 3.4rem square with `object-fit: cover` and every piece of art is 1024x1536, so the
     * page shows a square crop of a 2:3 portrait: about a third of each picture, 320 times. The
     * link is what gets you the rest, and it is a **real link to the file** so that with no script
     * it still works -- the same arrangement `mapFigure` uses, and for the same reason.
     *
     * Only the `img` is inside the link. The name beside it stays text, because a row whose name
     * is a link reads as a cross-reference to somewhere else in the book.
     */
    const first = art
      ? `<th scope="row" class="named"><a class="art__open" href="${ART_HREF}/${art}"`
        + ` data-name="${escape(name)}" aria-label="Open the picture for ${escape(name)}">`
        + `<img src="${shown(art, "thumb")}" alt="" loading="lazy" decoding="async"></a>`
        + `<span>${inline(row[0])}</span></th>`
      : `<th scope="row">${inline(row[0])}</th>`;
    out.push("<tr>" + first
      + row.slice(1).map(c => `<td>${inline(c)}</td>`).join("") + "</tr>");
  }
  out.push("</tbody></table></div>");
  return out.join("\n");
}

function render(md) {
  const lines = md.split(/\r?\n/);
  const out = [];
  const toc = [];
  const headingIds = new Set();
  const parents = [];
  let para = [];
  let chapter = null;

  const flush = () => {
    if (para.length) {
      const text = para.join(" ");
      out.push(leadArt(text, chapter) ?? `<p>${inline(text)}</p>`);
    }
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    /* The markers that are already in the markdown become the hook the stylesheet needs. */
    const open = /^<!-- generated: (\w+) -->$/.exec(line.trim());
    const close = /^<!-- \/generated: (\w+) -->$/.exec(line.trim());
    if (open) {
      flush();
      chapter = open[1];
      out.push(`<div class="reference" data-chapter="${chapter}">`);
      continue;
    }
    if (close) { flush(); chapter = null; out.push("</div>"); continue; }
    const map = /^<!-- map: (.+) -->$/.exec(line.trim());
    if (map) { flush(); out.push(mapFigure(map[1])); continue; }
    const marker = /^<!-- (plate|art|diagram|screen): (.+) -->$/.exec(line.trim());
    if (marker) {
      flush();
      const [, kind, what] = marker;
      if (kind === "plate") out.push(plateFigure(what));
      if (kind === "art") out.push(artMarker(what));
      if (kind === "diagram") {
        PLACED.diagrams.push(what);
        out.push(renderDiagram(what, { artDir: ART_DIR, inline, href: rel => shown(rel, "thumb") }));
      }
      if (kind === "screen") out.push(screenFigure(what));
      continue;
    }
    if (line.trim().startsWith("<!--")) continue;

    const heading = /^(#{1,4}) (.+)$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1].length;
      const base = anchor(heading[2]);
      let id = base;
      for (let suffix = 1; headingIds.has(id); suffix++) id = `${base}-${suffix}`;
      headingIds.add(id);
      if (level >= 2) {
        while (parents.at(-1)?.level >= level) parents.pop();
        const entry = { id, text: heading[2], level, children: [] };
        (parents.at(-1)?.children ?? toc).push(entry);
        parents.push(entry);
      }
      out.push(`<h${level} id="${id}">${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (line.startsWith("|")) {
      flush();
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      i--;
      out.push(table(rows, chapter));
      continue;
    }

    const bullet = /^\s*- (.*)$/.exec(line);
    if (bullet) {
      flush();
      const items = [];
      while (i < lines.length) {
        const m = /^\s*- (.*)$/.exec(lines[i]);
        if (m) { items.push(m[1]); i++; continue; }
        /* A wrapped continuation line is indented and belongs to the item above it. */
        if (/^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1] += ` ${lines[i].trim()}`; i++; continue; }
        break;
      }
      i--;
      out.push("<ul>" + items.map(t => `<li>${inline(t)}</li>`).join("") + "</ul>");
      continue;
    }

    const ordered = /^\s*\d+\. (.*)$/.exec(line);
    if (ordered) {
      flush();
      const items = [];
      while (i < lines.length) {
        const m = /^\s*\d+\. (.*)$/.exec(lines[i]);
        if (m) { items.push(m[1]); i++; continue; }
        if (/^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1] += ` ${lines[i].trim()}`; i++; continue; }
        break;
      }
      i--;
      out.push("<ol>" + items.map(t => `<li>${inline(t)}</li>`).join("") + "</ol>");
      continue;
    }

    if (line.trim() === "---") { flush(); out.push("<hr>"); continue; }
    if (line.trim() === "") { flush(); continue; }
    para.push(line.trim());
  }
  flush();
  return { body: out.join("\n"), toc };
}

/* -------------------------------------------- */
/*  The page                                    */
/* -------------------------------------------- */

/** The emoji stand-ins, replaced by the artwork, once the body is otherwise finished. */
function useRealIcons(html) {
  let out = html;
  let swapped = 0;
  for (const [label, name] of GLYPHS) {
    const svg = icon(name);
    if (!svg) continue;
    /* Only in a table's row label, which is where the two vocabulary tables put them, and only
     * where an emoji actually follows the name: `<th scope="row"><strong>Strike</strong> ⚔</th>`. */
    const re = new RegExp(`(<th scope="row"><strong>${label}</strong>)\\s*[^<\\s][^<]*?(</th>)`, "g");
    out = out.replace(re, (m, a, b) => { swapped++; return `${a}${svg}${b}`; });
  }
  return { html: out, swapped };
}

function subsectionLinks(entries) {
  return `<ul>${entries.map(entry => `<li><a href="#${entry.id}">${inline(entry.text)}</a>`
    + `${entry.children.length ? subsectionLinks(entry.children) : ""}</li>`).join("\n")}</ul>`;
}

function page({ body, toc }) {
  const nav = toc.map(entry => `<li><a href="#${entry.id}">${inline(entry.text)}</a>`
    + (entry.children.length ? `<details><summary aria-label="Sections in ${escape(entry.text).replaceAll('"', '&quot;')}">Sections</summary>`
      + `${subsectionLinks(entry.children)}</details>` : "") + "</li>").join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CardRPG Player's Handbook</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,600;1,400&family=Cinzel:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="book.css">
</head>
<body>
<a class="skip" href="#main">Skip to the handbook</a>
<nav id="toc" aria-label="Contents">
<details class="toc__book" open>
<summary class="toc__title">Contents</summary>
<ol>
${nav}
</ol>
</details>
</nav>
<main id="main">
${body}
</main>
<!--
  One dialog for all 320 pictures, and its src is set on the click.

  The map has a dialog of its own because there is one map. A dialog per row would put 320 more
  elements and a second 320 "img" tags on a page that already carries 320, in order to show one
  at a time. The thumbnail is a real link to the file, so this element is an upgrade and not the
  mechanism: with no script, or a browser without "dialog", the link shows the picture.

  No scroll box either. The continent is 3504 pixels across and needs a window you drag; a piece
  of card art is 1024x1536 and fits any screen, so the image is sized to the viewport and there is
  nothing to scroll.
-->
<dialog id="artview" class="artview" aria-label="The picture, at full size">
<form method="dialog"><button class="artview__close" aria-label="Close the picture">&times;</button></form>
<img class="artview__img" alt="" decoding="async">
<p class="artview__name"></p>
</dialog>
<script>
/* Leave the contents visible without JavaScript and start collapsed on smaller screens. */
const contents = document.querySelector(".toc__book");
if (matchMedia("(width < 72rem)").matches) contents.open = false;

/* Marks the section being read, so the contents list says where you are. Progressive: with no
   script the page is the whole document and every link still works. */
const marks = [...document.querySelectorAll("main h2[id]")];
const links = new Map([...document.querySelectorAll("#toc a")].map(a => [a.hash.slice(1), a]));
const spy = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    for (const a of links.values()) a.removeAttribute("aria-current");
    links.get(e.target.id)?.setAttribute("aria-current", "true");
  }
}, { rootMargin: "-10% 0px -85% 0px" });
for (const m of marks) spy.observe(m);

/* The map opens at its own size in a dialog you scroll. The link it upgrades is a real link to
   the image, so with no script, or a browser without dialog, clicking still shows the map. */
for (const open of document.querySelectorAll(".map__open")) {
  const dialog = document.getElementById(open.dataset.map);
  if (!dialog || typeof dialog.showModal !== "function") continue;
  open.addEventListener("click", e => {
    e.preventDefault();
    dialog.showModal();
    /* Start in the middle rather than the top-left corner, which is open sea. */
    const box = dialog.querySelector(".mapview__scroll");
    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
    box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
  });
  /* Clicking the backdrop closes it: the dialog's own box is the image, so a click that lands on
     the element itself rather than on anything inside it landed outside the picture. */
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
}

/* A row's picture opens at full size. One handler on the document rather than 320 listeners, and
   one dialog rather than 320: the link in the row carries everything the dialog needs. */
const artview = document.getElementById("artview");
if (artview && typeof artview.showModal === "function") {
  const shown = artview.querySelector(".artview__img");
  const caption = artview.querySelector(".artview__name");
  document.addEventListener("click", e => {
    const open = e.target.closest(".art__open");
    if (!open) return;
    e.preventDefault();
    /* Set before showing, so the dialog never opens on the picture it showed last. */
    shown.src = open.getAttribute("href");
    shown.alt = open.dataset.name || "";
    caption.textContent = open.dataset.name || "";
    artview.showModal();
  });
  /* The backdrop closes it, the same way the map's does: a click on the dialog element itself
     rather than on anything inside it landed outside the picture. */
  artview.addEventListener("click", e => { if (e.target === artview) artview.close(); });
  /* And the src is dropped on close, so a page left open is not holding a decoded image. */
  artview.addEventListener("close", () => { shown.removeAttribute("src"); });
}
</script>
</body>
</html>
`;
}

/* -------------------------------------------- */

/**
 * **The front door: one page, one link, and the numbers off the thing it links to.**
 *
 * Deliberately small. It is not a second handbook and not a pitch -- it is the page that answers
 * *where is the book* for somebody who was sent the bare address, and anything else on it is
 * something that has to be kept true.
 *
 * It wears the handbook's own stylesheet, which is why there is no CSS here: two stylesheets for
 * two pages of one project is how they stop looking like one project.
 */
export function buildFront({ chapters, tables, art }) {
  /* The cover plate, once it is drawn. From the root, so the path is the art's own. */
  const cover = PLATES.find(p => p.front);
  const coverUrl = cover && exists(cover.file) ? `rules/${shown(cover.file, "wide")}` : null;
  const coverFull = cover ? `foundry/cardrpg/art/${cover.file}` : null;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Card RPG</title>
<meta name="description" content="A tabletop role-playing game played with cards instead of dice, and the Foundry VTT system that runs it.">
<link rel="stylesheet" href="rules/book.css">
<style>
  .front { max-width: 36rem; margin: 4rem auto; padding: 0 1.5rem; }
  .front h1 { margin-bottom: 0.2em; }
  .front .front__sub { font-size: 1.1em; opacity: 0.85; margin-top: 0; }
  .front__go {
    display: inline-block; margin: 1.5rem 0 0.4rem; padding: 0.6em 1.2em;
    border: 2px solid currentColor; border-radius: 4px;
    font-size: 1.15em; font-weight: 700; text-decoration: none;
  }
  .front__count { opacity: 0.75; font-size: 0.95em; margin-top: 0.3em; }
  .front__rest { margin-top: 2.5rem; font-size: 0.95em; opacity: 0.85; }
  .front__cover { display: block; width: 100%; height: auto; border-radius: 4px; margin-bottom: 1.5rem; }
</style>
</head>
<body>
<main class="front">
${coverUrl ? `  <img class="front__cover" src="${coverUrl}" srcset="${coverUrl} 800w, ${coverFull} 1536w" sizes="(min-width: 39rem) 36rem, 100vw" alt="" width="1536" height="1024">\n` : ""}  <h1>Card RPG</h1>
  <p class="front__sub">A tabletop role-playing game played with cards instead of dice.</p>

  <p>Begin with a broken bridge, a ferry rope and a choice. Learn to play in Foundry VTT, then explore the four Ways and the Way of Oblivion.</p>

  <a class="front__go" href="rules/players-handbook.html">Read the player's handbook</a>
  <p class="front__count">${chapters} chapters with a separate illustrated reference library.</p>

  <p class="front__rest">The game runs as a system for <strong>Foundry VTT</strong>, which lives in
    this repository alongside the handbook it is built from.
    <a href="https://github.com/KaiSevelin/CardRPG">The source is on GitHub.</a></p>
</main>
</body>
</html>
`;
}

/* -------------------------------------------- */

/**
 * The whole page from the markdown, as a string.
 *
 * Exported and pure for the same reason `fill` is: the suite can then ask whether the committed
 * page still matches the committed markdown, which is the only way a generated file beside its
 * source does not quietly rot. Nothing here writes.
 */
export function buildPage(md) {
  MISSED.length = 0;
  for (const list of [PLACED.plates, PLACED.awaiting, PLACED.diagrams, PLACED.screens, PLACED.screensAwaiting]) list.length = 0;
  PLACED.art = 0;
  const rendered = render(md);
  const { html: body, swapped } = useRealIcons(rendered.body);
  return {
    html: page({ body, toc: rendered.toc }),
    chapters: rendered.toc.length,
    tables: (body.match(/<table>/g) ?? []).length,
    /* Counted off the rows, so the map's two copies of one picture do not read as two pieces. */
    /* The `a` went in on 2026-11-12: the count follows the link rather than the img, because the
       img is now one tag deeper and a count that missed it would have read zero and said nothing. */
    art: (body.match(/<a class="art__open(?: plate)?"/g) ?? []).length,
    maps: (body.match(/<figure class="map">/g) ?? []).length,
    icons: swapped,
    missed: [...MISSED],
    plates: [...PLACED.plates],
    awaiting: [...PLACED.awaiting],
    diagrams: [...PLACED.diagrams],
    screens: [...PLACED.screens],
    screensAwaiting: [...PLACED.screensAwaiting]
  };
}

export function buildReference(md) {
  // Normalise before extracting the title as well as rendering the body.
  md = md.replace(/\r\n?/g, "\n");
  const title=md.split("\n")[0].replace(/^# /,"");
  return buildPage(md).html.replace("CardRPG Player's Handbook",escape(title)+" · Card RPG")
    .replace('href="book.css"','href="../book.css"')
    .replaceAll("../foundry/","../../foundry/")
    .replaceAll(`src="${SCREEN_HREF}/`, `src="../${SCREEN_HREF}/`)
    /* src, srcset and a diagram's token all start a display copy's path the same way. */
    .replaceAll('="img/', '="../img/')
    .replace('<summary class="toc__title">Contents</summary>','<summary class="toc__title">Reference</summary><a href="../players-handbook.html#reference-library">Player’s Handbook</a>')
    .replace('<main id="main">','<main id="main"><p><a href="../players-handbook.html#reference-library">← Player’s Handbook</a></p>');
}

if (process.argv[1] && process.argv[1].endsWith("book.mjs")) {
  const dir=path.join(path.dirname(MD),"reference");
  const waiting = [], placed = [];
  for (const file of fs.readdirSync(dir).filter(f=>f.endsWith(".md"))) {
    const text=fs.readFileSync(path.join(dir,file),"utf8");
    const dest=path.join(dir,file.replace(/\.md$/,".html"));
    const html=buildReference(text);
    placed.push(...PLACED.plates);
    waiting.push(...PLACED.awaiting);
    if (!fs.existsSync(dest) || fs.readFileSync(dest,"utf8")!==html) fs.writeFileSync(dest,html,"utf8");
  }
  const built = buildPage(fs.readFileSync(MD, "utf8"));
  fs.writeFileSync(OUT, built.html, "utf8");
  fs.writeFileSync(FRONT, buildFront(built), "utf8");
  console.log(`wrote rules/players-handbook.html: ${built.chapters} chapters, `
    + `${built.tables} tables, ${built.art} pieces of art placed, ${built.maps} map, `
    + `${built.icons} emoji replaced by the game's own icons`);
  console.log("wrote index.html: the front door, with that page's own numbers on it");
  placed.push(...built.plates);
  waiting.push(...built.awaiting);
  console.log(`  ${placed.length} plates placed, ${placed.length - waiting.length} drawn and `
    + `${waiting.length} waiting for their picture; ${built.diagrams.length} diagrams; `
    + `${built.screens.length - built.screensAwaiting.length} of ${built.screens.length} screenshots taken`);
  const copies = refreshShown();
  console.log(`  ${copies.total} display copies of the art: ${copies.made} made, ${copies.kept} kept, `
    + `${copies.removed} removed`);
  if (built.missed.length) {
    console.log(`  ${built.missed.length} rows went without a picture:`);
    for (const m of built.missed) console.log(`    ${m}`);
  }
}
