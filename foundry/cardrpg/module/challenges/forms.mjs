/** Dialog helpers shared by the Table Board, NPC references and the staged hand. */
export const esc = value => foundry.utils.escapeHTML(String(value ?? ""));
export const warn = error => ui.notifications.warn(error.message ?? String(error));
export const option = (id, name, selected = false) =>
  `<option value="${esc(id)}"${selected ? " selected" : ""}>${esc(name)}</option>`;
export const field = (name, label, options) =>
  `<label>${label}<select name="${name}">${options}</select></label>`;

export function prompt(title, content, label, render, width = 540) {
  return foundry.applications.api.DialogV2.prompt({
    window: { title }, position: { width }, rejectClose: false,
    content: '<div class="cr-stage-form">' + content + '</div>',
    render: (_, app) => render?.(app.element.querySelector("form") ?? app.element,app),
    ok: { label, callback: (_, button) => new FormData(button.form) }
  });
}

export function deckOK(doc) {
  return doc?.documentName === "Cards" && doc.type === "deck" && doc.cards.size
    && doc.cards.every(card => card.type === "challenge");
}

export async function library(type) {
  const decks = type === "Cards";
  const world = decks ? game.cards : game.items;
  const pack = game.packs.get(decks ? "cardrpg.opposition" : "cardrpg.challenges");
  const docs = [...world, ...(pack?.visible ? await pack.getDocuments() : [])];
  return docs.filter(d => decks ? deckOK(d) : d.type === "challenge" && !d.getFlag("cardrpg", "runId") && !d.getFlag("cardrpg","edition"));
}

export async function dropped(event) {
  const raw = event.dataTransfer?.getData("text/plain");
  if (!raw) return null;
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (data.uuid) return fromUuid(data.uuid);
  return null;
}

export function dropZone(element, receive) {
  element.addEventListener("dragover", event => event.preventDefault());
  element.addEventListener("drop", async event => {
    event.preventDefault();
    event.stopPropagation();
    try { await receive(await dropped(event)); } catch (error) { warn(error); }
  }, true);
}
