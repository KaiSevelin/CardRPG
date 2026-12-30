/**
 * **The handbook's screenshots: what each one shows and what its numbers point at.**
 * [BUILT 2026-12-30]
 *
 * Taken by the live suite, not by hand: `node test/live.mjs --only=<any> --screens` sets each one up
 * the way a player would meet it, photographs `root` (or the box round several, since the tray's
 * own element has no size: its parts are placed on the screen separately), and measures where every callout's `sel`
 * sits inside the photograph. It writes the pictures and those positions to `rules/screens/`, and
 * the book puts the numbers on the picture and the labels under it. So the tray can be redesigned
 * and the handbook's pictures follow at the next run, numbers and all, with nobody re-placing a
 * marker.
 *
 * A callout whose element is not on the screen is a failure of the run, not a number quietly
 * left off: a label pointing at nothing is the stale screenshot this exists to prevent.
 */
export const SCREENS = [
  {
    name: "sheet", root: ".cardrpg.sheet",
    caption: "**Your character sheet.**",
    alt: "The character sheet, with the Tray and Level up buttons at the top.",
    callouts: [
      { label: "**Tray** brings up your cards.", sel: "[data-action=openTray]" },
      { label: "**Level up** opens the advancement graph.", sel: "[data-action=levelUp]" },
      { label: "**Stamina**, which pays for action cards in a fight.", sel: "[name='system.stamina.value']" }
    ]
  },
  {
    name: "tray", root: [".cr-hud__play", ".cr-hud__hand"],
    caption: "**The tray in a fight**, with one card's primary and another card's secondary staged.",
    alt: "The tray: the action hand along the bottom and the two stacks with the Play button above it.",
    callouts: [
      { label: "A card's **name**.", sel: ".cr-hud__hand .cr-card:not(.cr-card--harm) .cr-card__name" },
      { label: "Its **primary** half. Click it to stage it.", sel: ".cr-hud__hand .cr-card:not(.cr-card--harm) .cr-half--primary" },
      { label: "Its **secondary** half.", sel: ".cr-hud__hand .cr-card:not(.cr-card--harm) .cr-half--secondary" },
      { label: "Its **reaction**, which fires while the card stands upright.", sel: ".cr-hud__hand .cr-card:not(.cr-card--harm) .cr-half--reaction" },
      { label: "The **Primary** stack.", sel: ".cr-stack[data-half=primary]" },
      { label: "The **Secondary** stack.", sel: ".cr-stack[data-half=secondary]" },
      { label: "**Play** resolves both, in the order they are stacked.", sel: "button.cr-play[data-action=play]:not([data-scene-use])" }
    ]
  },
  {
    name: "challenge", root: [".cr-hud__play", ".cr-scene"],
    caption: "**A challenge on the scene side of the tray**, with a half in each stack.",
    alt: "The scene side of the tray: the challenge card, the two stacks and the approach hand.",
    callouts: [
      { label: "The **challenge** the GM invited you to.", sel: ".cr-challenge" },
      { label: "Your **approach hand**: click a half to stack it.", sel: ".cr-scene__hand" },
      { label: "**Attempt** commits what is stacked and draws Fate.", sel: "button.cr-play[data-action=skillPlay]" }
    ]
  },
  {
    name: "save", root: ".cr-hud__play",
    caption: "**A save waiting for you.** The difficulties are on its card before you choose.",
    alt: "A save card on the tray, showing the approaches that can meet it.",
    callouts: [
      { label: "The **danger** and the approaches that can meet it.", sel: ".cr-challenge[data-kind=save]" }
    ]
  },
  {
    name: "result", root: ".chat-message:has(.cr-result)",
    caption: "**The result in chat**: what was played, the Fate card and what it came to.",
    alt: "A chat card with the result of a Strike.",
    callouts: []
  },
  {
    name: "levelup", root: ".cr-levelup",
    caption: "**The advancement graph.** Select a node on your frontier to see what it gives and what it closes.",
    alt: "The level-up pane: the graph of nodes and the panel describing the selected one.",
    callouts: [
      { label: "The **graph**: what you own, and what is connected to it.", sel: ".cr-graph" },
      { label: "The selected node's **rewards**, and the branches it would close.", sel: ".cr-levelup__side" }
    ]
  }
];

export const screenNamed = name => SCREENS.find(s => s.name === name) ?? null;
