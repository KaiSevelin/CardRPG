/**
 * **Put a link into the journal the GM is writing.**  **[BUILT 2026-12-21]**
 *
 * The two macros, *Insert challenge link* and *Insert save link*, and the link buttons on the
 * Table Board all end here. Three places, tried in order:
 *
 *   1. The text editor the GM last typed in, at its cursor, if it is still open. Foundry keeps its
 *      editors private, so the editor is remembered when it takes focus, and the text goes in as
 *      typed text: the editor sees an ordinary insertion and saves it the ordinary way.
 *   2. The page showing in the frontmost open journal, as a new paragraph at the end. If that page
 *      is open in an editor, the text goes into the editor instead: saving the editor would
 *      overwrite a paragraph written to the page underneath it.
 *   3. The clipboard, with a note saying so.
 */

let lastEditor = null;

/** Remember the last editor that had focus. Called once, at ready. */
export function trackEditors() {
  document.addEventListener("focusin", event => {
    const editor = event.target?.closest?.(".ProseMirror[contenteditable=true]");
    if (editor) lastEditor = editor;
  });
}

/** The text page showing in the frontmost open journal, or null. */
export function openJournalPage() {
  const sheets = [...foundry.applications.instances.values()]
    .filter(app => app.rendered && app.document?.documentName === "JournalEntry");
  if (!sheets.length) return null;
  const front = sheets.includes(ui.activeWindow) ? ui.activeWindow
    : sheets.sort((a, b) => (b.position?.zIndex ?? 0) - (a.position?.zIndex ?? 0))[0];
  const page = front.document.pages.get(front.pageId);
  return page?.type === "text" ? page : null;
}

function typeInto(editor, text) {
  if (!editor?.isConnected) return false;
  editor.focus();
  if (!document.execCommand("insertText", false, text)) return false;
  ui.notifications.info("Inserted into the open editor.");
  return true;
}

/** Insert `text`, and say where it went: "editor", "page" or "clipboard". */
export async function insertText(text) {
  if (typeInto(lastEditor, text)) return "editor";
  const page = openJournalPage();
  const editing = page && [...foundry.applications.instances.values()]
    .find(app => app.rendered && app.document === page)
    ?.element?.querySelector(".ProseMirror[contenteditable=true]");
  if (editing && typeInto(editing, text)) return "editor";
  if (!editing && page?.isOwner) {
    const html = "<p>" + foundry.utils.escapeHTML(text) + "</p>";
    await page.update({ "text.content": (page.text.content ?? "") + html });
    ui.notifications.info("Added to " + page.name + ".");
    return "page";
  }
  await game.clipboard.copyPlainText(text);
  ui.notifications.warn("Open a journal page or an editor first. The link is on the clipboard: " + text);
  return "clipboard";
}
