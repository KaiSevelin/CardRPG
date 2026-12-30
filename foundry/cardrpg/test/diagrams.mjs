/**
 * **Board diagrams for the documents, drawn as SVG from a few lines each.**  [BUILT 2026-12-30]
 *
 * Why not commission them as pictures like the plates: an image model is told to put no text in a
 * picture, cannot keep a count of squares or the end of an arrow exact, and would have to be
 * redrawn every time a rule moved -- Shield Wall changed the day before these were written. A
 * diagram here is a declaration: a board, the figures on it with the game's own token art, the
 * ground, the walls and the arrows. The page builds it, so it is exact, it is in the page's own
 * colours in both themes, and it changes with one edit.
 *
 * **What the rules decide is computed, not drawn.** The ground an Overwatch watches is worked out
 * with the engine's own numbers -- `CARDRPG.watchArc` and `CARDRPG.facings` -- by the same angle
 * test `watches` uses in `resolve.mjs`, and a Blast's footprint by the same Chebyshev radius as
 * everywhere else, so a diagram cannot show a wedge the game does not watch.
 *
 * A diagram is placed by a marker, `<!-- diagram: cover -->`, and a marker naming nothing here is
 * a build error, the same as a map or a plate.
 *
 * Coordinates are `[column, row]` from the top left, in squares. A wall is a segment along the grid
 * lines, `[x1, y1, x2, y2]`, in the same units.
 */
import fs from "node:fs";
import path from "node:path";
import { CARDRPG } from "../module/config.mjs";
import { SHELVES, slug, DELIVERY } from "../module/art.mjs";

const S = 40;              /* one square, in the SVG's own units */
const PAD = 6;

/* -------------------------------------------- */
/*  The diagrams                                */
/* -------------------------------------------- */

export const DIAGRAMS = {
  arrival: {
    caption: "**Leaving is free; arriving is answered.** The goblin walks up and arrives beside you, "
      + "so an upright Sidestep steps you to a square out of its reach and its Strike finds nobody. "
      + "A goblin that was already beside you and shuffles a square has not arrived.",
    panels: [{
      cols: 8, rows: 3,
      figures: [
        { at: [2, 1], token: "Starter Warrior", side: "you", label: "You" },
        { at: [3, 1], token: "Goblin", side: "foe", label: "arrives" }
      ],
      ghosts: [[6, 1]],
      marks: [
        { from: [6, 1], to: [3, 1], kind: "move" },
        { from: [2, 1], to: [1, 0], kind: "step", label: "Sidestep" }
      ]
    }]
  },

  cover: {
    caption: "**Cover gives a ranged attack disadvantage**, and it comes in two kinds: an "
      + "**obstacle** such as a crate or a parapet, and **figures** standing in the way, ally or "
      + "enemy. Shooting down from **high ground** at a target that is not on it takes the cover "
      + "from figures away; the crate still counts. A melee Strike at an adjacent target ignores "
      + "cover altogether.",
    panels: [
      {
        title: "On the flat",
        cols: 8, rows: 5,
        ground: [{ at: [5, 1], kind: "cover", label: "crate" }],
        figures: [
          { at: [0, 2], side: "you", letter: "A", label: "You" },
          { at: [6, 1], token: "Goblin", side: "foe" },
          { at: [6, 3], token: "Goblin Archer", side: "foe" },
          { at: [4, 3], token: "Goblin", side: "foe" }
        ],
        marks: [
          { from: [0, 2], to: [6, 1], kind: "shot", label: "disadvantage" },
          { from: [0, 2], to: [6, 3], kind: "shot", label: "disadvantage", below: true }
        ]
      },
      {
        title: "From high ground",
        cols: 8, rows: 5,
        ground: [{ at: [0, 1], kind: "high", label: "high" }, { at: [0, 2], kind: "high" },
          { at: [0, 3], kind: "high" }, { at: [5, 1], kind: "cover", label: "crate" }],
        figures: [
          { at: [0, 2], side: "you", letter: "A", label: "You" },
          { at: [6, 1], token: "Goblin", side: "foe" },
          { at: [6, 3], token: "Goblin Archer", side: "foe" },
          { at: [4, 3], token: "Goblin", side: "foe" }
        ],
        marks: [
          { from: [0, 2], to: [6, 1], kind: "shot", label: "disadvantage" },
          { from: [0, 2], to: [6, 3], kind: "clear", label: "no cover", below: true }
        ]
      }
    ]
  },

  "shield-wall": {
    caption: "**A shield covers the side it faces.** A Town Guard's *Shield Wall* puts the guard "
      + "beside it in cover against ranged attacks, but only from the shield's side: an archer who "
      + "comes round to the far side shoots past it. An area attack comes over the shields either way.",
    panels: [{
      cols: 9, rows: 5,
      shield: { waller: [6, 1], target: [6, 2] },
      figures: [
        { at: [0, 0], side: "you", letter: "A", label: "You" },
        { at: [8, 4], side: "ally", letter: "B", label: "Friend" },
        { at: [6, 1], token: "Town Guard", side: "foe", label: "Shield Wall" },
        { at: [6, 2], token: "Town Guard", side: "foe" }
      ],
      marks: [
        { from: [0, 0], to: [6, 2], kind: "shot", label: "disadvantage", below: true },
        { from: [8, 4], to: [6, 2], kind: "clear", label: "no cover" }
      ]
    }]
  },

  "through-allies": {
    caption: "**You can walk through an ally but not through an enemy.** The squares Foundry lights "
      + "for your Move pass through a friend's square and never end in it, so in a corridor the "
      + "person at the back can still reach the front.",
    panels: [{
      cols: 7, rows: 1,
      walls: [[0, 0, 7, 0], [0, 1, 7, 1]],
      figures: [
        { at: [0, 0], side: "you", letter: "A", label: "You" },
        { at: [1, 0], side: "ally", letter: "B" },
        { at: [5, 0], token: "Goblin", side: "foe" }
      ],
      marks: [{ from: [0, 0], to: [4, 0], kind: "move", label: "Move 4", below: true }]
    }]
  },

  overwatch: {
    caption: "**The ground you watch.** Turn your figure to face it: an Overwatch covers your "
      + "weapon's range in a narrow wedge ahead, and a wall stops it. The first enemy to walk into "
      + "the lit squares takes the shot. Here a shortbow faces east.",
    panels: [{
      cols: 9, rows: 7,
      walls: [[4, 0, 4, 3]],
      watch: { from: [1, 3], facing: "e", range: 6 },
      /* The path the goblin walks, square by square: the first square of it inside the wedge is
       * where the shot lands, and the suite holds the drawing to that. */
      path: [[3, 6], [4, 6], [5, 6], [5, 5]],
      figures: [
        { at: [1, 3], token: "Starter Warrior", side: "you", label: "You", facing: "e" },
        { at: [5, 5], token: "Goblin", side: "foe" }
      ],
      ghosts: [[3, 6]],
      marks: [
        { from: [3, 6], to: [5, 6], kind: "move" },
        { from: [5, 6], to: [5, 5], kind: "move" },
        { from: [1, 3], to: [5, 5], kind: "shot", label: "the held shot" }
      ]
    }]
  },

  "forced-movement": {
    caption: "**A push moves a figure in a straight line**, and the figure spends none of its own "
      + "Move. It goes straight over difficult ground, and it stops in the last free square before "
      + "a wall or another figure.",
    panels: [{
      cols: 8, rows: 3,
      ground: [{ at: [3, 1], kind: "difficult" }],
      figures: [
        { at: [1, 1], side: "you", letter: "A", label: "You" },
        { at: [4, 1], token: "Goblin", side: "foe", label: "stops" },
        { at: [5, 1], token: "Goblin", side: "foe" }
      ],
      ghosts: [[2, 1]],
      marks: [{ from: [2, 1], to: [4, 1], kind: "push", label: "push 3", lift: 1 }]
    }]
  },

  "blast-aimed": {
    caption: "**Blast or Aimed.** A Blast catches everyone in its area, your friends and you "
      + "included. An Aimed area catches only enemies. Either way the area is measured from the "
      + "square you aim at, and Fate is drawn once for all of it.",
    panels: ["blast", "aimed"].map(kind => ({
      title: kind === "blast" ? "Blast 1" : "Aimed 1",
      cols: 7, rows: 5,
      area: { at: [4, 2], radius: 1, kind },
      figures: [
        { at: [0, 2], side: "you", letter: "A", label: "You" },
        { at: [3, 3], side: "ally", letter: "B", label: kind === "blast" ? "caught" : "spared" },
        { at: [4, 1], token: "Goblin", side: "foe" },
        { at: [5, 2], token: "Goblin", side: "foe" }
      ],
      marks: [{ from: [0, 2], to: [4, 2], kind: "shot" }]
    }))
  },

  passage: {
    caption: "**The passage at the start of the fight.** The Warrior has the Goblin beside him and "
      + "the Goblin Archer six squares back down the tunnel, which is exactly the shortbow's range.",
    panels: [{
      cols: 10, rows: 1,
      walls: [[0, 0, 10, 0], [0, 1, 10, 1]],
      figures: [
        { at: [1, 0], token: "Starter Warrior", side: "you", label: "Warrior" },
        { at: [2, 0], token: "Goblin", side: "foe", label: "Goblin" },
        { at: [7, 0], token: "Goblin Archer", side: "foe", label: "Archer" }
      ],
      marks: [{ from: [7, 0], to: [1, 0], kind: "shot", label: "6 squares", below: true }]
    }]
  }
};

/* -------------------------------------------- */
/*  The rules, computed                         */
/* -------------------------------------------- */

/** Chebyshev distance: a diagonal step is one square, as it is everywhere in this game. */
const away = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Whether two segments cross, endpoints excluded: a line along a wall's end is not through it. */
function crosses([ax, ay], [bx, by], [cx, cy, dx, dy]) {
  const det = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (det === 0) return false;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / det;
  const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / det;
  return t > 0 && t < 1 && u >= 0 && u <= 1;
}

const centre = ([x, y]) => [x + 0.5, y + 0.5];

/**
 * **The squares an Overwatch watches**, by the angle test `watches` uses: in range, not the
 * watcher's own square, inside `CARDRPG.watchArc` of the facing, and no wall between centres.
 */
export function watchedSquares({ from, facing, range }, cols, rows, walls = []) {
  const angle = CARDRPG.facings[facing]?.angle;
  if (angle === undefined) throw new Error(`a diagram faces "${facing}", which CARDRPG.facings has not got`);
  const out = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const d = away([x, y], from);
    if (d < 1 || d > range) continue;
    const bearing = (Math.atan2(x - from[0], -(y - from[1])) * 180 / Math.PI + 360) % 360;
    const off = Math.abs(((bearing - angle + 540) % 360) - 180);
    if (off > CARDRPG.watchArc / 2) continue;
    if (walls.some(w => crosses(centre(from), centre([x, y]), w))) continue;
    out.push([x, y]);
  }
  return out;
}

/** A Blast's or an Aimed area's footprint: every square within the radius of the one aimed at. */
export const footprint = ({ at, radius }, cols, rows) => {
  const out = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
    if (away([x, y], at) <= radius) out.push([x, y]);
  return out;
};

/* -------------------------------------------- */
/*  Drawing                                     */
/* -------------------------------------------- */

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

/** A token's file, by the creature's name, off the same shelves the game reads. */
function tokenFile(name, artDir) {
  for (const shelf of SHELVES.filter(s => s.kind === "token")) {
    if (!shelf.list.some(e => e.name === name)) continue;
    const rel = `${shelf.dir}/${slug(name)}.${DELIVERY.format}`;
    if (artDir && !fs.existsSync(path.join(artDir, rel)))
      throw new Error(`a diagram uses the token "${name}", and ${rel} is not drawn`);
    return rel;
  }
  throw new Error(`a diagram uses a token named "${name}", which no token shelf has`);
}

const at = ([x, y]) => [PAD + x * S, PAD + y * S];
const mid = sq => at(sq).map(v => v + S / 2);

function arrow(mark, id) {
  const [x1, y1] = mid(mark.from);
  const [x2, y2] = mid(mark.to);
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const trim = 15;
  const a = [x1 + ux * trim, y1 + uy * trim];
  const b = [x2 - ux * trim, y2 - uy * trim];
  const lift = (mark.lift ?? 0) * S * 0.38;
  const cls = `dg-mark dg-mark--${mark.kind}`;
  const head = mark.kind === "clear" || mark.kind === "shot" ? "shot" : "move";
  const line = lift
    ? `<path class="${cls}" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 - lift * 2).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}" marker-end="url(#${id}-${head})"/>`
    : `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" marker-end="url(#${id}-${head})"/>`;
  if (!mark.label) return line;
  const lx = (a[0] + b[0]) / 2;
  const ly = (a[1] + b[1]) / 2 - lift + (mark.below ? 13 : -6);
  return line + `<text class="dg-label dg-label--mark" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${esc(mark.label)}</text>`;
}

function figure(f, artHref, artDir, clip) {
  const [x, y] = at(f.at);
  const cx = x + S / 2, cy = y + S / 2, r = 16.5;
  let body;
  if (f.token) {
    const rel = tokenFile(f.token, artDir);
    const href = typeof artHref === "function" ? artHref(rel) : `${artHref}/${rel}`;
    body = `<circle class="dg-disc" cx="${cx}" cy="${cy}" r="${r}"/>`
      + `<image href="${esc(href)}" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"><title>${esc(f.token)}</title></image>`;
  } else {
    body = `<circle class="dg-disc dg-disc--plain" cx="${cx}" cy="${cy}" r="${r}"/>`
      + `<text class="dg-letter" x="${cx}" y="${cy + 4.5}">${esc(f.letter ?? "")}</text>`;
  }
  const ring = `<circle class="dg-ring dg-ring--${f.side}" cx="${cx}" cy="${cy}" r="${r}"/>`;
  const facing = f.facing
    ? (() => {
      const step = CARDRPG.facings[f.facing].step;
      const n = Math.hypot(step[0], step[1]);
      const tx = cx + (step[0] / n) * (r + 5), ty = cy + (step[1] / n) * (r + 5);
      return `<circle class="dg-facing" cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3"/>`;
    })()
    : "";
  const label = f.label
    ? `<text class="dg-label" x="${cx}" y="${y + S - 1}">${esc(f.label)}</text>` : "";
  return `<g class="dg-figure">${body}${ring}${facing}${label}</g>`;
}

function panel(p, artHref, artDir, id) {
  const w = PAD * 2 + p.cols * S, h = PAD * 2 + p.rows * S;
  const out = [];
  out.push(`<svg class="dg-board" viewBox="0 0 ${w} ${h}" role="img"`
    + `${p.title ? ` aria-label="${esc(p.title)}"` : ""} xmlns="http://www.w3.org/2000/svg">`);
  out.push(`<defs>`
    + `<marker id="${id}-move" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="dg-head dg-head--move" d="M0 0L10 5L0 10z"/></marker>`
    + `<marker id="${id}-shot" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="dg-head dg-head--shot" d="M0 0L10 5L0 10z"/></marker>`
    + `</defs>`);
  out.push(`<rect class="dg-paper" x="0" y="0" width="${w}" height="${h}" rx="4"/>`);
  for (let y = 0; y < p.rows; y++) for (let x = 0; x < p.cols; x++) {
    const [sx, sy] = at([x, y]);
    out.push(`<rect class="dg-sq" x="${sx}" y="${sy}" width="${S}" height="${S}"/>`);
  }
  if (p.watch) for (const sq of watchedSquares(p.watch, p.cols, p.rows, p.walls)) {
    const [sx, sy] = at(sq);
    out.push(`<rect class="dg-watch" x="${sx}" y="${sy}" width="${S}" height="${S}"/>`);
  }
  if (p.area) for (const sq of footprint(p.area, p.cols, p.rows)) {
    const [sx, sy] = at(sq);
    out.push(`<rect class="dg-area dg-area--${p.area.kind}" x="${sx}" y="${sy}" width="${S}" height="${S}"/>`);
  }
  for (const g of p.ground ?? []) {
    const [sx, sy] = at(g.at);
    out.push(`<rect class="dg-ground dg-ground--${g.kind}" x="${sx + 2}" y="${sy + 2}" width="${S - 4}" height="${S - 4}" rx="2"/>`);
    if (g.kind === "high") out.push(`<path class="dg-high" d="M${sx + 4} ${sy + 12}L${sx + 10} ${sy + 5}L${sx + 16} ${sy + 12}"/>`);
    if (g.label) out.push(`<text class="dg-label" x="${sx + S / 2}" y="${sy + S / 2 + 4}">${esc(g.label)}</text>`);
  }
  for (const [x1, y1, x2, y2] of p.walls ?? []) {
    const [ax, ay] = at([x1, y1]), [bx, by] = at([x2, y2]);
    out.push(`<line class="dg-wall" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>`);
  }
  for (const g of p.ghosts ?? []) {
    const [cx, cy] = mid(g);
    out.push(`<circle class="dg-ghost" cx="${cx}" cy="${cy}" r="16.5"/>`);
  }
  for (const m of p.marks ?? []) out.push(arrow(m, id));
  p.figures.forEach((f, n) => {
    const [x, y] = at(f.at);
    const clip = `${id}-c${n}`;
    out.push(`<clipPath id="${clip}"><circle cx="${x + S / 2}" cy="${y + S / 2}" r="16.5"/></clipPath>`);
    out.push(figure(f, artHref, artDir, clip));
  });
  out.push("</svg>");
  return out.join("");
}

/**
 * A diagram as the page shows it: a figure with one board or several side by side, and the
 * caption under them. `inline` renders the caption, so emphasis in it works as in the prose.
 */
export function renderDiagram(name, { artHref, artDir, inline, href }) {
  /* `href` maps a token's path under art/ to what the page links; `artHref` is a plain prefix. */
  if (href) artHref = href;
  const d = DIAGRAMS[name];
  if (!d) throw new Error(`a page asks for a diagram named "${name}", which DIAGRAMS has not got`);
  const id = `dg-${slug(name)}`;
  const boards = d.panels.map((p, i) => `<div class="dg-panel">${panel(p, artHref, artDir, `${id}-${i}`)}`
    + `${p.title ? `<p class="dg-title">${esc(p.title)}</p>` : ""}</div>`).join("");
  return `<figure class="dg dg--${d.panels.length > 1 ? "pair" : "one"}">`
    + `<div class="dg-panels">${boards}</div>`
    + `<figcaption>${inline(d.caption)}</figcaption></figure>`;
}
