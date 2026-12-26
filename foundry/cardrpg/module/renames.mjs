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
import { ALL_SKILLS } from "./content/cards.mjs";

/*
 * **A character is a linked token.**  [FIXED 2026-12-24]
 *
 * Reported as *insufficient Focus after a long rest*, with the sheet showing 12 of 12. The
 * Starter Warrior's tokens were unlinked, as every pack actor was, so the sheet opened from the
 * token was the token's own copy: the rest restored that copy's Focus, and the challenge, which
 * finds a character by its id, read the world actor's, which was still 1. Challenges, saves, the
 * tray's GM queries and the board all name a character by id, so a character is one actor.
 *
 * So a character is made linked, a character's token is placed linked, and the active GM links
 * the ones a world already has once on ready. A token's own changes are left behind by the link,
 * which is the point: the world actor is the character.
 */
export function registerCharacterLinks() {
  Hooks.on("preCreateActor", actor => {
    if (actor.type === "character" && !actor.prototypeToken?.actorLink) {
      actor.updateSource({ "prototypeToken.actorLink": true });
    }
  });
  Hooks.on("preCreateToken", token => {
    if (token.actor?.type === "character" && !token.actorLink) token.updateSource({ actorLink: true });
  });
  /*
   * **A spell dropped on prepared without room goes into the book.**  [FIXED 2026-12-24]
   * Preparing from the sheet checks the free slots, but a spell dragged from another sheet or a
   * compendium came with `prepared` already set and nothing asked; the sheet then read *1 of 0
   * slots*. Only a drop onto the sheet is checked (`cardrpgDrop`, sheets.mjs): code that writes a
   * prepared spell means it. A ritual costs no slot and is left alone.
   */
  Hooks.on("preCreateItem", (item, data, options, userId) => {
    const actor = item.parent;
    if (!options?.cardrpgDrop) return;
    if (item.type !== "spell" || !actor || actor.type !== "character" || !item.system.prepared) return;
    if (item.system.outsideBudget) return;
    const cost = (item.system.strength ?? 0) * (item.system.copies ?? 1);
    if (cost <= (actor.system.spellSlots?.free ?? 0)) return;
    item.updateSource({ "system.prepared": false, "system.copies": 1, "system.copiesUsed": 0 });
    if (userId === game.user.id) {
      ui.notifications?.info(`${item.name} went into ${actor.name}'s book: no free slot to prepare it in.`);
    }
  });
}

/** Link every character's prototype and placed tokens. The active GM only; idempotent. */
export async function linkCharacters() {
  if (!game.users?.activeGM?.isSelf) return 0;
  let linked = 0;
  for (const actor of game.actors ?? []) {
    if (actor.type !== "character" || actor.prototypeToken?.actorLink) continue;
    await actor.update({ "prototypeToken.actorLink": true });
    linked++;
  }
  for (const scene of game.scenes ?? []) {
    const updates = scene.tokens.contents
      .filter(t => !t.actorLink && game.actors.get(t.actorId)?.type === "character")
      .map(t => ({ _id: t.id, actorLink: true }));
    if (!updates.length) continue;
    await scene.updateEmbeddedDocuments("Token", updates);
    linked += updates.length;
  }
  if (linked) console.log(`cardrpg | linked ${linked} character token(s) to their sheets`);
  return linked;
}

export const CARD_RENAMES = Object.freeze({
  "Lift": { name: "Up the Sleeve", art: ["/lift.webp", "/up-the-sleeve.webp"] },
  /* [RENAMED 2026-12-27] The Strength card, which shared its name with a creature Tactic that
   * does something else (cover, not Block). The Tactic is a slate and keeps its name. */
  "Shield Wall": { name: "Lock Shields", art: ["/shield-wall.webp", "/lock-shields.webp"] },
  /* [RENAMED 2026-12-25] The approach card, which shared its name with a Warrior action card. The
   * `type` keeps the action card of the old name where it is. */
  "Quick Hands": { name: "Nimble Fingers", type: "skill",
    art: ["/skill/quick-hands.webp", "/skill/nimble-fingers.webp"] }
});

/** Rename every card the table lists, of the type it names, in every card stack of the world. */
export async function renameRetiredCards() {
  if (!game.users?.activeGM?.isSelf) return 0;
  let renamed = 0;
  for (const stack of game.cards ?? []) {
    const updates = stack.cards
      .filter(card => CARD_RENAMES[card.name] && card.type === (CARD_RENAMES[card.name].type ?? "action"))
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

/*
 * **Approach cards printed before they had two halves, reprinted.**  [FIXED 2026-12-24]
 *
 * The approach cards became two-halved on 2026-12-22 (a primary on the face, a secondary on the
 * support line), but a character's skill deck is built once, when the character is made, and
 * nothing rebuilt it. A world made before then kept the old single-half cards: *Out of the Light*
 * as Shadow 1 alone, *Sharp Eyes* as Wits 1 alone. A player saw one option on the card and no way
 * to play a secondary.
 *
 * So the active GM walks every stack on ready and reprints, from the content, every approach card
 * that prints no secondary where the content now prints one. Nothing else is touched: a card that
 * already has two halves is the player's as it stands. An Expertise raise recorded on the card is
 * carried over when it raised the same approach the reprinted face carries, up to the cap of 3.
 * Old extra copies stay in the deck, each now with both halves. It is idempotent.
 */
const EXPERTISE_CAP = 3;
export async function reprintSkillCards() {
  if (!game.users?.activeGM?.isSelf) return 0;
  const printed = new Map(ALL_SKILLS.map(def => [def.name, def]));
  let reprinted = 0;
  for (const stack of game.cards ?? []) {
    const updates = stack.cards
      .filter(card => card.type === "skill" && !card.system.support?.value
        && printed.get(card.name)?.support?.value)
      .map(card => {
        const def = printed.get(card.name);
        const raises = (card.getFlag("cardrpg", "advancement") ?? [])
          .filter(r => r?.kind === "expertise").length;
        const kept = raises && card.system.approach === def.approach ? raises : 0;
        return { _id: card.id, system: {
          approach: def.approach, wild: !!def.wild, benefit: def.benefit ?? "",
          value: Math.min(EXPERTISE_CAP, (def.value ?? 1) + kept),
          support: { ...def.support }
        } };
      });
    if (!updates.length) continue;
    await stack.updateEmbeddedDocuments("Card", updates);
    reprinted += updates.length;
  }
  if (reprinted) console.log(`cardrpg | reprinted ${reprinted} approach card(s) with both halves`);
  return reprinted;
}
