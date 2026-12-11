/**
 * **Cards the game has renamed, carried across in worlds that already hold them.**
 * **[BUILT 2026-12-11]**
 *
 * A card's name lives on the Card document rather than in its system data, so `migrateData` never
 * sees it: a world built before a rename keeps the old name in every deck that was dealt one, and
 * nothing in the content matches it any more -- the level-up pane would think the node's card was
 * never granted, and the art path would name a file that is gone.
 *
 * So the active GM walks every card stack once on ready and renames what this table lists. The
 * name, the face's name and the face's art change together, because the art key is the slug of the
 * name. It is idempotent: a world with nothing to rename writes nothing.
 *
 * - **Lift -> Up the Sleeve** (rules review B12): the Cutpurse's Signature, renamed so that *Lift*
 *   is only the keyword that removes a condition.
 */
export const CARD_RENAMES = Object.freeze({
  "Lift": { name: "Up the Sleeve", art: ["/lift.webp", "/up-the-sleeve.webp"] }
});

/** Rename every action card the table lists, in every card stack of the world. */
export async function renameRetiredCards() {
  if (!game.users?.activeGM?.isSelf) return 0;
  let renamed = 0;
  for (const stack of game.cards ?? []) {
    const updates = stack.cards
      .filter(card => card.type === "action" && CARD_RENAMES[card.name])
      .map(card => {
        const { name, art } = CARD_RENAMES[card.name];
        const faces = (card.toObject().faces ?? []).map(face => ({
          ...face,
          name: face.name === card.name ? name : face.name,
          img: typeof face.img === "string" ? face.img.replace(art[0], art[1]) : face.img
        }));
        return { _id: card.id, name, faces };
      });
    if (!updates.length) continue;
    await stack.updateEmbeddedDocuments("Card", updates);
    renamed += updates.length;
  }
  if (renamed) console.log(`cardrpg | renamed ${renamed} card(s) the game has since renamed`);
  return renamed;
}
