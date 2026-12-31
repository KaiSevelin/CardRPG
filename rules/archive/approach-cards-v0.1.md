# Approach cards with primary and secondary halves

**Card RPG · Change proposal v0.1 · 17 December 2026**

Requirements draft through decision 142. The [starting deck](#starting-deck-approved-for-playtesting), [occupation pairs](#occupation-pairs-approved-for-playtesting), [occupation tags](#occupation-tags-approved-for-playtesting), [first Way cards](#your-first-way) and [advancement cards](#advancement-cards-approved-for-playtesting) are approved for the first playtest. The [Player’s Handbook](../players-handbook.md#3-checks-and-challenges) describes the game as it works today.

See the [consistency review and Foundry execution plan](approach-cards-v0.1-plan.md) for the implementation order, checks against the existing game and playtest priorities. The [detailed checklist](#foundry-implementation-outline) groups requirements by subject.

## The rule at the table

> Play one half of an approach card. If you like, add the other half from a different card. On a check, another player can supply that second card. **Match approaches to add their values. Mix approaches to try two ways through.** Resolve Fate once. Either approach can win the attempt.

The primary and secondary halves work like the two halves of an action card. You can play either half alone. With two cards, choose one primary and one secondary. Commit both before revealing hidden opposition or drawing Fate.

### Focus and your hand

**Spend one Focus for each approach card you commit.** Start with 12 Focus. Drawing cards is free. Before a check or save, Foundry fills any empty slots. After each attempt, discard only the committed cards. Keep your other cards and automatically refill to your hand limit, even after spending your last Focus. When the deck runs out, shuffle the discard pile and continue drawing.

| What you commit | Your Focus cost | Helper's Focus cost |
|---|---:|---:|
| One card on your own | 1 | — |
| Two cards on your own | 2 | — |
| One card each | 1 | 1 |

With **1 Focus**, you can commit one playable card from your hand. A helper can still supply the second card on a check. With **0 Focus**, you keep your cards but cannot commit one to lead, help or save. You can still attempt or save with no card: Fate is drawn, only a kept Critical succeeds and no token can help. You start with one token, and levelling can add more. A short rest costs one token and restores all Focus. A long rest restores both resources to their maxima.

**Rests reshuffle.** Both rests shuffle your approach discard pile back into your approach deck. A long rest also shuffles both hands into their decks with the discards and deals fresh hands.

For example, you start with five cards and 12 Focus. You play two cards, keep three and draw two replacements. You now have five cards and 10 Focus. On the next check you offer a card to a friend. You spend one Focus only if your friend commits your card.

**When you draw Taint, take 1 damage ignoring armour, discard it and draw a replacement for free.** Body Taint goes into your action discard pile and Mind Taint goes into your approach discard pile. You take damage when the card is drawn. Replace it from the same deck without spending Stamina or Focus. Each copy can hurt you only once during the same refill.

For example, you have one empty slot and draw Mind Taint followed by Wits. You take 1 damage, keep the Wits card and spend no Focus. In combat, if you draw Body Taint followed by a Wound, take 1 damage and keep the Wound in your hand. It occupies the slot as usual.

**Taint affects only the creature that gained it.** A monster that gains Body Taint gets its own action deck, just as it would for a Wound. Put the card in its discard pile. When the monster draws Body Taint as its intent, it takes 1 damage ignoring armour, discards the card and draws a replacement intent for free. Mind Taint goes into the monster’s own approach discard pile and follows the same rule when drawn, with a replacement approach card.

**At three Taint cards, a player character or monster gains Signs of Corruption.** Count Body and Mind Taint together, including cards in the discard piles. A monster with two Body Taint and one Mind Taint gains the condition as soon as it receives the third card. Add it only once. It carries no Health penalty and stays even if the total drops below three. A full Cleansing heals the condition. Bound Taint remains until its own release requirements are met.

**A Cleansing Draught removes one random unbound Taint card.** Foundry gives every eligible card across both decks an equal chance of removal. The draught leaves Signs of Corruption in place, even if it removes the last Taint card.

**Doubt occupies a hand slot until the scene ends.** Drawing it costs no Focus. You cannot play it, offer it as help or exchange it with Refresh. With one Doubt in a four-card hand, you have three cards to choose from. If Doubt fills every slot, follow the usual rules for having no playable cards.

**When an effect puts Doubt directly into your hand, fill empty slots first.** For each Doubt that needs room in a full hand, Foundry randomly discards one playable approach card and puts the Doubt in its place. This costs no Focus. If you had offered the discarded card as help, Foundry withdraws the offer and updates the lead’s choices.

**If Doubt fills every slot, put any additional Doubt in the approach discard pile.** For example, if you hold three Doubt cards and one playable card and receive two more Doubt directly, the first replaces the playable card. The second goes straight to the discard pile and can return on a later reshuffle.

**Doubt affects creatures in the same way.** A creature with two Doubt cards in a three-card hand has only one card available for a save. At the end of combat, the creature’s [normal reshuffle](#automatic-monster-saves) includes all its Doubt cards. They can come straight back into its new hand.

**The GM clicks End Scene when the narrative scene ends.** Everyone puts all Doubt from their hand into their ordinary discard pile, then refills empty slots for free. If you run out of cards during this refill, shuffle the discard pile as usual. You can draw the same Doubt again immediately. Keep your other cards and your current Focus. Changing the active map has no effect on your hand.

**A short or long rest permanently removes one Doubt card.** Refresh cannot exchange Doubt, so a rest is how a player gets rid of one. The GM can also remove Doubt when its cause is resolved in the story. For example, if you learn that the companion you thought you abandoned escaped safely, the GM can remove the Doubt that came from leaving them behind. Removed cards stay out of future reshuffles.

## What the players know

**Show the current objective and overall progress.** For example, the tray might read **Stage 2 of 4 · Rig the line**. Players can see the shared failure count and allowance. The GM sees the full sequence. Reveal the next objective when that stage begins.

**The GM describes what is at stake.** When someone offers help, describe any obvious danger their plan exposes them to before the lead commits. Keep the exact consequence private until the challenge ends in failure. For example, the GM describes the water rising towards the last open gate. Only if the party fails the challenge does Foundry reveal that the watch has sealed the gate and trapped them below. A failed attempt that still permits a retry leaves that consequence hidden.

**Ritual recipes remain readable in full.** Players can plan around all the instructions, materials, timings and costs in a recipe they can read. The tray follows the current step. The opposition, GM hints and hidden difficulties stay out of the recipe.

For a **skill check**, the GM draws or selects the opposition card in secret before describing the obstacle. Give clues through the description. Keep both the eligible approaches and their difficulties hidden until the players commit.

If a failed stage can be retried, the GM decides whether the obstacle stays the same. By default, leave the revealed card in play. If circumstances change, the GM can draw or select a new hidden card and describe what has changed.

For a **save**, show every eligible approach and its difficulty before the player chooses cards. Saves are always personal.

### Improvised checks

For an unexpected obstacle, the GM can choose **One-step check**, enter the goal and set a difficulty for each of two or three approaches. No saved deck is needed. The GM describes the obstacle and keeps the approaches and numbers hidden until the lead clicks **Commit**. Use the usual rules for assistance, Fate and tokens.

For example, the GM describes a runaway ore cart rattling towards a crowd. The brake lever is bent and the points are within reach. The GM enters Might 5 to pull the brake or Wits 3 to divert the cart. Players hear the description before choosing cards. Foundry reveals both options after commitment.

### Failures and retries

**Foundry shows everyone how many failures the party has used and how many the challenge allows.** The count carries across stages. An accepted failure or a kept Fate Miss counts once. A Partial wins the stage without adding a failure.

The challenge ends in failure when the count exceeds the allowance. With one failure allowed, the party can retry after the first failure. The next failure ends the challenge, even if it happens on a later stage. With zero allowed, the first failure ends it.

When the next failure would end the challenge, show that risk before commitment. If the lead can still spend a token, show **Accepting this failure will end the challenge** beside the choice. A kept Fate Miss stands without a token prompt.

### Opposition cards

**Each opposition card lists two or three different approaches, each with its own difficulty.** Only those approaches can meet the challenge. An unlisted approach has no default difficulty. The same rule applies to cards the GM creates. The limit applies to each card, so a deck can still contain any number of cards.

**Use 2 to 4 for most printed difficulties in the first playtest.** Occasionally use 1 for an obvious opening, or 5 or 6 for a particularly demanding method. These are guidelines for writing cards. Apply the step modifier afterwards, even when it takes the final difficulty outside that range.

**Every opposition card includes a short narrative hint for the GM.** Before the players commit, the GM can use the hint as written or adapt it to the scene. The hint describes something the characters can notice. It stays on the GM's screen, even after the difficulties are revealed.

For example, **Concealed Spring** might allow Wits 2, Agility 4 or Might 6. Its GM hint could read like this.

> As you touch the latch, you hear a faint metallic click from somewhere inside the lock.

A player who commits Wits 2 and Lore 1 tests Wits against 2. Lore cannot win this attempt. If neither approach matches, use the usual Fate and token rules below.

## A gate beneath Firma

Water is rising in the trade tunnel. A rusted gate blocks your caravan. You recognise the old gateworks, but someone has changed the counterweights. Do you trust the design, watch the chains move, or try both?

Sharp Eyes comes from the shared deck. The Way of Mind grants The Long Study, and Elemental Magic adds The Shape of It.

| Card | Primary | Secondary |
|---|---|---|
| The Long Study | Lore 2 | Wits 2 |
| The Shape of It | Wits 3 | Lore 1 |
| Sharp Eyes | Shadow 2 | Wits 1 |

Once the players commit, the GM reveals **Lore 3 or Wits 3**. For these examples, Fate adds zero and nobody has a bonus.

| What you play | What you test | Result |
|---|---|---|
| The Long Study alone | Lore 2 | Short by one. You keep the other cards. |
| The Long Study and Sharp Eyes | Lore 2 and Wits 1 | Both fall short. The two values stay separate. |
| The Shape of It and Sharp Eyes | Wits 4 | Success with a point to spare. You spot the instant the chain goes slack. |
| The Shape of It and a friend's Sharp Eyes | Wits 4 | Same result. Your friend watches the chain while you work the gate. |

Suppose instead the GM reveals **Lore 4 or Wits 1**. If you committed **Lore 2 and Wits 1**, Wits gets the caravan through. Lore alone would have failed.

## What changes

| Today | Proposed |
|---|---|
| Drawing an approach card costs one Focus. | Committing an approach card costs one Focus. Opening hands and refills are free. |
| Foundry evaluates every permitted approach, including a blank improved by Mastery. | Only the one or two approaches you actually play can succeed. |
| Push spends another matching card. | Playing both halves with the same approach replaces Push. |
| Assistance adds the offered rating to the lead's attempt. | The helper contributes the missing half. Its own approach determines where its value goes. |
| An edge comes with the card. | Replace narrative edges with four standard benefits. A benefit belongs to a specific half. |
| Training can raise a printed one to two. | Remove training without replacement. Existing training grants no skill tags. |
| Challenges use rounds, turns and passing. | Outside combat, play flows freely. The same character can lead consecutive attempts. |

## Card design and benefits

Cards can be complementary (Wits 2 / Lore 1), balanced (Wits 2 / Lore 2) or specialised (Wits 2 / Wits 1). Each half has a value. Some halves also carry a benefit. An advancement card might offer Wits 3 / Lore 1.

**Choose an approach independently for each Versatile half you play.** Advantage, Steadfast and Decisive each apply only once per attempt, even if both played halves grant the same benefit. A helper's half counts just like your own. An unused half contributes nothing. The same benefit rules apply to personal saves. Foundry includes Advantage and Steadfast in its suggested Fate draw. The GM has the final say on that draw.

| Benefit | Rule |
|---|---|
| **Advantage** | Draw two Fate cards and keep the better one. Use the same kept card for both approaches. |
| **Steadfast** | Remove every disadvantage from the draw. Any advantage stands. |
| **Versatile** | Choose one approach for this half before committing. Keep its printed value. |
| **Decisive** | Upgrade any Partial to a full success, whatever its source. Pay the usual cost of obtaining the Partial. On a check, there is no Partial consequence. On a save, avoid the effect completely. |

**Inspiration** has **Versatile 1 / Versatile 1**. Play either half and choose its approach before committing. For example, alongside a Wits 2 primary, Inspiration can give you Wits 3 or let you try Wits 2 and Lore 1. Inspiration refills like any other card and grants no extra draw.

With two copies of Inspiration, play the primary from one and the secondary from the other. Choose Lore twice for **Lore 2**, or choose Lore and Wits for **Lore 1 and Wits 1**. Both options also work when a helper supplies the second copy.

**Example.** You commit Lore 2 with Advantage and Lore 1 with Decisive. You have Lore 3 and keep the better of two Fate cards. If you fall short by one or two, you may spend a token to add 2 for a Partial. Decisive turns it into a full success. Fall short by more and the token cannot help. If you decline to pay, the failure stands. A kept Fate Miss cannot become a Partial.

### Before committing

**The GM has the final say on advantage and disadvantage.** Describe what you are doing and discuss the circumstances before committing. The GM can rule that a check or save is normal, has advantage or has disadvantage. A skill tag, a Secret or an NPC's motives can inform that ruling. Invoking one does not automatically change the draw.

Foundry suggests **Normal**, **Advantage** or **Disadvantage** based on the circumstances the player enters, active conditions, equipment drawbacks and the benefits on the selected halves. The player can accept the suggestion or change it to match the GM's ruling.

**A condition that applies to either played approach affects the suggested draw for the whole attempt.** For example, Invisible gives advantage on Shadow. If you play Shadow 1 and Wits 3, Foundry suggests Advantage. The same kept Fate card applies to both scores. Playing Wits alone would give you no advantage from Invisible.

**Apply Steadfast first.** If either played half grants Steadfast, remove all disadvantage from the draw. Any advantage remains. This is the default, not a suggestion. When Steadfast removes a disadvantage, Foundry tells the GM that disadvantage is unexpected on that play. Without Steadfast, advantage and disadvantage together give a Normal draw.

For example, you wear a Great Helm and play Wits with the Steadfast half of Keep Your Footing. The helm gives you disadvantage on Wits. Steadfast removes it. If the GM also grants advantage for your skill tag, Foundry suggests Advantage for the whole attempt.

For example, the GM gives you disadvantage on a slippery beam. You play Steadfast, so the draw is Normal, and the result tells the GM that the disadvantage was unexpected. If the beam is too steep for anyone to keep their footing, the GM can raise the difficulty instead.

**Drink a Draught of Borrowed Dawn between attempts.** If you want a token in reserve for a +2, drink before committing your check. Once you commit, finish resolving the outcome before drinking again. This includes any decision to spend a token. If you can retry, you may drink before the next attempt. For a [save](#choosing-how-to-respond-to-a-save), the restriction starts as soon as the save is called.

Clicking **Commit** resolves the attempt immediately. Foundry charges each contributor one Focus per committed card, reveals any hidden opposition, draws Fate using the final selection and offers the player a token decision when applicable. It never applies the draw benefits again or asks the GM for a second confirmation.

### One attempt, one result

1. **Declare the goal.** Describe how the chosen half or halves contribute to it. You can use two different copies of the same card. You cannot play both halves of one copy.
2. **Choose the approaches.** Each half contributes one named approach and its printed value. Make a separate choice for each Versatile half now. Commit the cards, then reveal any hidden opposition.
3. **Combine matching values.** Wits 2 and Wits 1 give Wits 3. Lore 2 and Wits 1 remain separate. Only approaches allowed by the obstacle can win.
4. **Apply each contributor's bonuses.** Each character adds their applicable bonuses once per approach they contribute. Two copies of Wits Mastery turn your Wits 2 and Wits 1 into Wits 5. Lore Mastery cannot introduce Lore into a Wits-only play. On a ritual step, apply the lead’s [Ritual Magic](#ritual-magic) to each distinct approach total.
5. **Resolve Fate once.** Draw from the lead’s Fate deck and apply the lead’s Fate-modifying features. On checks and saves, double the kept numerical Fate value and add it to each eligible total. For example, a +1 brings Lore 2 and Wits 1 to Lore 4 and Wits 3. A −1 brings them to Lore 0 and Wits −1. If either total meets its own difficulty, the attempt succeeds. Beating both still wins just one stage.
6. **Resolve the outcome.** Even if neither approach matches, draw Fate. A Critical succeeds. A kept Fate Miss always fails. On an ordinary failed check, including a mismatch, resolve any eligible prepared **Hold to the Bargain** reaction first. If the check still fails, the lead may spend one token to add 2 to one played approach after the draw. If that reaches its difficulty, the result is a Partial. Foundry offers the token only when it can reach, so an unmatched approach never gets the offer. Either kind of Partial wins the stage. The GM may add a consequence unless Decisive upgrades the result. Decide separately on each attempt.

For example, you play Decisive but fall short at the gate. An ally uses **Hold to the Bargain**. The ally spends the prepared spell to turn the failure into a Partial. Decisive makes it a full success. The gate opens, you keep your token and the GM adds no Partial consequence.

### When to reshuffle Fate

**Reshuffle the Fate deck once if any card drawn is a Miss or Critical.** Only the kept card determines the outcome. For example, with advantage you draw a Miss and a +1. Keep the +1, resolve the attempt and reshuffle. If you draw both a Miss and a Critical, advantage keeps the Critical and disadvantage keeps the Miss. Either way, reshuffle once.

**Remove temporary Fate cards as soon as you draw them**, even if you keep the other card. Blessed adds a temporary Critical. Cursed adds a temporary Miss. Both still trigger the reshuffle, but the temporary cards stay out of the deck.

For example, with advantage you draw a temporary Miss and a +1. You keep the +1, remove the temporary Miss and reshuffle the remaining Fate cards.

### When you keep a Wild

**Only a kept Wild triggers Wild Magic.** It adds zero to your total. If you draw a Wild and a +1 with advantage, keep the +1 and skip Wild Magic. With disadvantage, keep the Wild and draw one Wild Magic card. Even if both Fate cards are Wild, you keep just one and trigger Wild Magic once.

**When Wild ties with zero, advantage keeps zero and disadvantage keeps Wild.** Apply Fate features before comparing the cards. If *No Worse Than That* turns a −2 into zero, use the same rule. The order you draw the cards makes no difference.

### When you keep a Critical

**You succeed and the GM grants a narrative benefit**, even if neither approach matched the obstacle. At the flooded gate, the chain might slide free so quietly that the sentry keeps walking. The party wins this stage and still faces the next one.

Foundry announces the Critical and reminds the GM to describe the benefit. It does not automatically restore Focus or tokens.

### When a check ends in a Partial

**The stage succeeds.** The GM can use the opposition card's suggested complication, draw a Twist, improvise a consequence or let the success stand without a complication. A consequence must leave the success intact. If Decisive upgraded the Partial to a full success, skip this decision.

For example, the lock opens on a Partial against Concealed Spring. The GM might describe a loud snap that alerts a guard. The door still opens and the party can move on.

In Foundry, show the GM the suggested complication alongside **Draw a Twist** after the Partial. **[BUILT 2026-12-25]** It draws one card from the scene Twist deck, once per Partial, and a Burn card is paid by the lead. A Time card lowers the failure allowance by one, never below the failures already counted. **[BUILT 2026-12-25]** The GM's challenge card also carries a minus and a plus beside **Failures allowed**, to change the allowance on the fly within the same limit. The GM decides what to share. Play continues without waiting for a choice. On a personal save, use the relief listed for that save.

### Wards and ritual consequences

**A ward is spent by the Twist it cancels.** After a Partial, the GM chooses whether to click **Draw a Ritual Twist**. When the drawn Twist matches a prepared ward, Foundry spends the ward and discards the Twist. Nothing else spends a ward: a suggested complication or an improvised mishap is the GM's to describe, and no ward answers it. The stage still succeeds on a Partial.

For example, the GM draws a Twist after a Partial and it is Backlash. **The Ashen Skin** cancels it and is spent. It cannot then protect against a later Backlash or Deeper.

### Mastery and approach totals

**Each copy of Mastery adds 1 to the total for its named approach.** Add matching halves first, then apply each contributor's Mastery once per copy to the approach they contributed. This works on checks and saves. The printed values and benefits on the cards stay the same.

With one copy of Lore Mastery, Lore 2 and Lore 1 give you **Lore 4** before Fate. If you play Lore 2 and Wits 1 instead, you have **Lore 3 and Wits 1**. If you play only Wits, Lore Mastery has no effect.

Mastery features have no group and stack without a limit. Two copies of Wits Mastery give you +2 to Wits, even when you earn both at the same level.

### Anyone can help

**The lead must play at least one card of their own.** If the lead has no playable card or no Focus, another eligible character can take over before the attempt, using their own cards and bonuses. The original lead contributes no bonuses. If nobody can take over, the lead may still attempt with no card. Fate is drawn, and with nothing on the table only a kept Critical succeeds. No token can help, because its +2 has no approach to reach with.

For example, if a ritual requires the designated scribe to complete a step and the scribe has no playable card, the step fails. A helper cannot supply the scribe's only card.

Any player can offer the second card and explain what their character does. For a ritual, only [participants who joined at the start](#reading-a-ritual-recipe) can offer help. The lead chooses whether to accept. If the lead played a primary, the helper offers a secondary. If the lead played a secondary, the helper offers a primary.

**The lead always draws Fate**, even when the helper supplies the primary half. If you lead with a secondary and your helper has *No Worse Than That*, their feature cannot change a −2 in your deck. If you have the feature yourself, the −2 counts as zero for both approaches.

**Each character brings their own conditions to the approach they contribute.** Combine the effects from the lead and the accepted helper for the shared Fate draw. Apply Steadfast before cancelling advantage against disadvantage. The GM has the final say.

For example, you play Wits and an invisible friend helps with Shadow. Foundry suggests Advantage. If you also have disadvantage on your contribution, it suggests Normal. If your friend plays Wits and you play Shadow, their invisibility gives you no advantage.

**Two cards is the limit for the whole attempt.** A lead who has already selected two cards can replace one with an offer before committing. Other offers return to their owners unspent. Nobody can add a third card after seeing the opposition or Fate.

**If you must make a save before the lead commits, Foundry automatically withdraws your offer.** This costs no Focus and leaves the offered card available for your save, even if the lead had selected it. Foundry tells the lead and updates the totals. A pending save takes priority over new checks and offers from that character. Once the save is resolved, you may offer help again if the attempt is still open.

**If you’re leading and must save before you commit**, Foundry clears your card selections and all offers for that attempt. Everyone keeps their unspent cards and Focus. Resolve your save first. If the challenge continues, choose cards again for the same step. Helpers can make fresh offers. The reset leaves the obstacle, progress and costs already paid unchanged.

For example, you play Lore 2 to read the gate mechanism. A friend offers Wits 1 to watch the chain. You now have a Wits route as well. If the obstacle allows only Lore, that Wits card cannot raise your Lore score.

If you both play Lore 2, your one Lore Mastery and your friend's two Lore Masteries give the party **Lore 7**.

**On a failed check, the GM decides who suffers the consequences based on what each character did.** If the winch breaks, a helper bracing the gate beside you might also be caught under it. A helper calling out instructions from the gallery is clear of the falling gate.

### Skill tags

At character creation, the free **occupation** node grants one starting skill tag. **Origins** grant no skill tags. They retain their other rewards and background. After character creation, characters gain tags only through **levelling** or an **explicit GM grant**.

Skill tags are free text. Each occupation or advancement that awards a tag specifies its wording in the node. The GM can write any tag directly on a character sheet without registering it in a catalogue. Both kinds work the same way.

On a check, either contributor may invoke a relevant tag they possess. On a personal save, the player may invoke their own tag only with the GM's approval.

**The GM can grant advantage on any check or save, even without a skill tag.** For example, a character already sheltered under a stone arch might have advantage against falling masonry. Multiple sources of advantage still give just one extra Fate card.

**A skill tag never adds a number.** It can earn advantage, and nothing else. There is no training bonus on a check: an approach card's printed value is what it is, before items, Mastery and Fate.

### Equipment bonuses

**[RULED 2026-12-25] Any item with an approach line can help a check or save, through its item group.** The whole attempt takes **one item from each group** ([core-rules](../core-rules.md) §5, *Bonus groups*): playing two cards gives the same allowance as playing one, and a helper does not add a second allowance. Bonuses from different groups add together, with no cap but the groups. On an assisted check, a helper's item counts only in a group the lead has left empty.

Before committing, explain how each item helps. The GM decides which items apply in conversation at the table. **Foundry adds an item whose line names no situation for you**, such as *Might +1*; take it out if it does not belong. An item whose line names a situation, such as *Shadow +1 (locks and mechanisms)*, you add yourself from the Items deck. Each item adds what it prints once, to one matching approach its owner contributes. Mastery is separate.

**What an item does decides its group, not what it is made of.** A magical lockpick is still a Tool and an enchanted signet still Station. An ordinary item adds **+1**; an exceptional or magical one adds what it prints.

| Group | How it helps | Examples |
|---|---|---|
| Tool | The implement doing its job | Lockpicks, Climbing Rope, Smith's Tools, Smith's Hammer, Lantern, Travelling Cloak |
| Make | How well a thing was made or enchanted | A finer make of an item you already use |
| Power | A force you channel | Holy Symbol, Pilgrim's Token |
| Station | How the world sees you | Fine Clothes, Signet Ring, Gaming Set |
| Wonder | Nothing else | Token of the Soot Club, Dreamwort Tin |

For example, the GM agrees that your Gaming Set and Fine Clothes both help you win over a noble at the gambling table. Both are Station, so only one counts: Presence 2 becomes **Presence 3** before Fate. A Signet Ring would not change that, because it is Station too. All three name a situation, so you choose the one you add.

**Equipment drawbacks apply while you wear the item**, even if you select another item for its bonus. Foundry checks the approaches you contribute on a check or save. A drawback that applies to either half affects the shared Fate draw. The GM has the final say.

For example, if you wear a Great Helm and play Wits alongside Agility, Foundry suggests Disadvantage. The same applies if you help a friend with Wits. If you play Agility and your friend supplies Wits, your helm has no effect on the draw.

For example, the GM agrees that a Repair Kit will help you mend a broken winch. Lore 2 and Lore 1 together give Lore 3, and the kit brings that to Lore 4. If you play Lore 2 and Wits 1 instead, the kit adds to one of them, not both.

You examine a jewelled clasp in a dark tunnel using a jeweller's loupe. A friend holds a lantern steady so you can see the setting. You play Wits 2 and your friend adds Wits 1. Both items are Tools, so only one counts: your loupe adds +1 Wits for a total of **Wits 4** before Fate. An exceptional loupe worth +2 would bring the total to **Wits 5**.

**The Kit**, the Burglar's Signature, grants **+2 Shadow** when you use it to overcome a physical obstacle, such as picking a lock, opening a barred door or slipping through a latched window. It fills your Tool group for the attempt. The obstacle's difficulties stay the same.

### Treating a Wound

**Each patient gets one treatment attempt between long rests.** Treatment requires a **Healer’s Kit**. Resolve it as a one-step challenge with no retries. Use **Lore 4** to choose the right treatment or **Agility 4** to stitch the wound with steady hands. **[RULED 2026-12-25]** The kit grants **+1** to whichever of the two you play. Treatment is a set procedure, so its numbers are published.

A success, including a Partial, removes **one Wound** from the patient. On a Partial the GM may add a complication, but the Wound stays healed. A failure, including a kept Fate Miss, leaves the Wound in place and uses up the patient’s attempt. Changing healers does not grant another attempt.

**The patient’s next long rest restores their treatment attempt.** The rest also heals one Wound as usual. A short rest or a rest taken only by the healer leaves the patient’s treatment limit unchanged.

### Crafting an item

> **[MOVED 2026-12-31]** The live rule is the handbook's [Make something](../players-handbook.md#make-something).

**[RULED 2026-12-25] Crafting is a check or a challenge the GM calls.** Agree what you are making, which approaches fit the work and which items or workshop it needs. A fitting item adds its bonus through its group as usual: Smith's Tools to Might, a Repair Kit to Lore.

- **A small job** is one check: a single stage with the difficulties the GM sets.
- **A larger piece** is a staged challenge, one stage per step of the work, with a failure allowance on the challenge card. The GM names how long each stage takes, usually a day or a week.
- **Materials** cost about **half the item's listed price**. Adjust it for local shortages, salvage or work the party must commission. Pay when the work begins.
- **A Partial makes the item**, and the GM may add a flaw or a cost. A failure that exceeds the allowance wastes the time and the materials.

Magical items are found, awarded or made by a recipe ritual, never by an ordinary craft check.

### NPC motivations

> **[MOVED 2026-12-31]** The live rule is the handbook's [Talk, know and prepare](../players-handbook.md#talk-know-and-prepare), and the GM's side is [Running the people of Firma](../gm/npcs.md).

Keep the NPC's desires, fears and boundaries in plain language. The GM judges how the offer affects the NPC before commitment. Use these guidelines when making the ruling.

- If the offer serves the NPC's interests, grant advantage.
- If it threatens those interests, impose disadvantage.
- If it does both, the motives cancel. Unrelated motives have no effect.

For example, opening a gate could let a guard's family escape but cost the guard their livelihood. Those motives cancel. If you bring a signed order that protects the guard's job, helping the family now gives you advantage.

A firm boundary can make a request impossible until circumstances change. If the NPC already has every reason to agree, the GM can let the request succeed without a check.

### Secrets

> **[MOVED 2026-12-31]** The live rule is the handbook's [Talk, know and prepare](../players-handbook.md#talk-know-and-prepare).

Keep Secrets as permanent Foundry documents that players can collect, read and share. Using a Secret never spends it. Describe how you use the information and let the GM decide what it changes. A Secret grants no automatic bonus.

For example, you discover that the guard captain smuggles supplies through the tunnels. Mentioning the hidden cargo might persuade him to let you through. Once his superiors learn of the smuggling, that threat may lose its force. Your record of the route could still help you find another way in.

### Preparation

> **[MOVED 2026-12-31]** The live rule is the handbook's [Talk, know and prepare](../players-handbook.md#talk-know-and-prepare).

Describe what you do to prepare and agree with the GM on how it changes the situation. The GM may give a clue, allow an item, grant advantage or decide the obstacle is already solved. If preparing involves a risk of its own, the GM can call for a separate skill check using the ordinary rules.

For example, before crossing an underground river, you secure a rope to a stone pillar. The GM might grant advantage on the crossing. If the pillar is crumbling, the GM might first ask how you test the anchor.

### Time and combat

Outside combat, assistance costs the helper one Focus and the committed card. An offer that is declined or withdrawn costs nothing. There are no challenge rounds or passes.

During combat, a voluntary skill check costs the character their entire turn. Helping also costs the helper their turn. The GM handles timing and circumstances. Use Foundry's existing **End turn** button to skip the turn without playing an action. A prompted save costs no turn and accepts no assistance.

**If combat breaks out during a ritual, every participant must spend each turn maintaining it.** This includes the reader and anyone waiting to lead or help on a later step. Use **End turn** without playing an action. Characters outside the ritual can fight to protect the participants.

**While maintaining a ritual in combat, you cannot play reactions**, including defensive reactions and reaction spells. You still make prompted saves as usual and may spend a token for the listed relief. Automatic effects that require no reaction continue to work.

**The GM decides when enough time has passed to attempt a ritual step, even during combat.** Follow the timing in the recipe. A group already chanting the final words can finish while their allies hold the door. If the next step takes an hour, a few combat rounds will only keep the work going.

When the GM calls for the check, the lead and any helper play their approach cards as part of maintaining the ritual. Resolve the step as usual, including Focus costs and any permitted retries. The GM decides when a retry is possible. Ending a combat turn never advances the ritual by itself.

**[RULED 2026-12-25] A ritual is interrupted when a participant leaves the site, falls unconscious, abandons the chant to join the fight, cannot pay a cost or fails a concentration save.** Foundry interrupts it by itself for a fall to 0 Health, an unpaid cost and a failed save. The GM closes it with the X for anything else they see happen. See [Interrupting a ritual](#interrupting-a-ritual).

**When a participant loses Health, they make a concentration save.** Only the injured participant makes the save. Use the same difficulties as creature control. Count the Health lost at once, after protection, from any source: a hit, a condition, a Twist, a drawn Taint or Health you pay as a cost. Every loss calls for a save. Either approach can succeed.

| Health lost at once | Presence | Wits |
|---|---:|---:|
| 1–4 | 3 | 4 |
| 5 or more | 5 | 6 |

Success keeps the ritual going. On an ordinary failure, if a token's +2 would reach, spend one token to keep concentrating or let the ritual end. Otherwise the ritual ends. A kept Fate Miss interrupts the ritual immediately. The save affects concentration only. The damage still stands.

### Refresh, saves and rituals

- **Refresh** costs one token for the whole exchange. Choose one or more playable approach cards in your hand to discard. You can Refresh at zero Focus, but still need Focus to play. Keep the others and refill your hand for free. Exchanging three cards costs one token and leaves your Focus unchanged.
- **Saves** use one or two halves from the affected character's own hand. You can use your own [equipment](#equipment-bonuses) with the GM’s agreement. On an ordinary failure, one token buys the listed relief if its +2 would reach a difficulty. With zero Focus or no playable card, Fate is still drawn: only a kept Critical saves, and no token can help.
- **Rituals and copying** use the same play for each required check. Playing two approaches never completes two steps. Existing roles, costs and consequences still apply.
- **Monsters** use the same combinations within their own hand and Focus allowance. Ordinary monsters have no tokens; an exceptional one may have a few, as the Queen and the Troll King do. Each half of an ordinary monster's approach card carries only an approach and a number. Exceptional monsters may also have benefits on individual halves, such as Steadfast on an ancient demon's Might primary or Versatile on a spirit's secondary.

### Choosing how to respond to a save

**When one danger affects several player characters, Foundry prompts their players at the same time.** Each character makes a separate save with their own hand, Focus, Fate deck and tokens. You can resolve your save even if another player has yet to respond.

**Foundry resolves every creature’s save [automatically](#automatic-monster-saves), even when you control it.** You still choose its combat actions. If a blast catches you and your summoned demon, you choose your own save. The demon uses its own hand, Focus and Fate deck, and its tokens if it has any.

**Finish a committed check before starting a save.** If a save is called after you commit, Foundry queues your save until your check is resolved, including your decision about spending a token. The save then opens with your remaining resources. Other characters can still save immediately.

For example, you have one token left when you fail a check and a save is called. Spend it for +2 and a Partial and you’ll face the save with no tokens. Accept the failure and you’ll still have that token available for save relief.

**From the moment a save is called until it is resolved, you cannot use Refresh or drink a Draught of Borrowed Dawn.** Foundry fills empty slots for free before opening the prompt. Choose from that hand and use the tokens you already have. Closing the prompt leaves both restrictions in place. Committing a save costs one Focus per card. The normal refill is free.

For example, a bridge collapses while you’re secured by a climbing rope. The GM agrees the rope helps you haul yourself up. Select it before committing your Might card and add its Might bonus once before Fate.

**You can attempt a save even when none of your cards match.** For example, a collapsing ceiling allows Might or Agility. You can still commit Lore and draw Fate. Only a kept Critical can win the draw because Lore has no difficulty to meet. Resolve the draw before deciding whether to spend a token.

| Situation | What happens |
|---|---|
| You keep a Critical | The save succeeds, even with no matching approach. |
| You fail on an ordinary Fate card | If a token's +2 would reach a difficulty, you may spend one token for the listed relief. Decisive upgrades that relief to full success. With no matching approach the +2 has nothing to reach, so no token can help. |
| You keep a Fate Miss | Take the full effect. No token can change it. |
| You have zero Focus or no playable card | Draw Fate anyway. Only a kept Critical saves you. No token can help. |
| You choose **Accept full effect** before committing | Keep your hand and Focus and take the full effect immediately. You draw no Fate and cannot spend a token for relief. |

**Closing a save prompt leaves the decision pending.** Reopen the save from the tray to continue. The GM can resolve the pending decision if the player is unavailable.

Before **Commit**, closing the prompt plays no cards and draws no Fate. After an ordinary failure, closing the token prompt preserves the result and leaves the token unspent. When you return, choose whether to spend a token or accept the effect. The original cards stay committed and the Fate result stands.

### Reading a ritual recipe

**The recipe describes what to do.** Read the instructions, describe how you carry them out and choose your cards. The GM uses opposition suited to that activity and gives a clue about the obstacle. As with other checks, the eligible approaches and their difficulties stay hidden until you commit.

**Begin a ritual outside combat.** Before the GM clicks **Begin Ritual**, review the participants, reader, materials, wards and costs. You can still change the plan or cancel safely. Once the ritual begins, [interruption counts as failure](#interrupting-a-ritual), even before anyone plays the first card.

**The same participants stay for the entire ritual.** They can take turns leading and helping, but nobody can join, leave or take someone else’s place midway. If a participant leaves, the ritual is interrupted.

**Spend each step’s ingredients when the step begins.** The first step begins when the GM clicks **Begin Ritual**. Keep reusable implements throughout the ritual and give any offering only when the ritual succeeds.

**Each success, including a Partial, automatically starts the next step** and spends its ingredients immediately. The GM decides when enough time has passed to attempt that step. A retry stays on the current step and costs no additional ingredients. Success on the final step completes the ritual.

For example, the first step burns incense and the second uses powdered silver. If you interrupt the first step, you keep the silver. If your token’s +2 turns a failure on the first step into a Partial, the second step begins and you use the silver straight away.

**Pay for missed sleep and strenuous work together when you commit the first check of each step.** Nobody taking part can rest during the ritual. Each participant spends one token per missed night of sleep, even if they only help with one step. A strenuous step costs an extra token for the lead or for everyone, as the recipe states.

**Each participant must pay their own share.** Before committing, a participant who is short can drink a [Draught of Borrowed Dawn](#draught-of-borrowed-dawn) to restore one token, once any [pending save](#choosing-how-to-respond-to-a-save) is resolved. If only the lead owes the extra token for strenuous work, another eligible participant can take the lead.

**If anyone still cannot pay, the ritual is interrupted and fails.** The group keeps any tokens and Focus it has yet to spend. Ingredients already used and draughts already drunk are lost. Another participant cannot pay your share.

On a retry, spend Focus for the new cards played. The group has already paid for the step’s missed sleep and strenuous work, even if someone else leads the retry.

For example, after one sleepless night, you lead a step that is strenuous for the lead alone. You spend two tokens and every other participant spends one. On an ordinary failure, you need another token to turn that failure into a Partial.

**Only the designated reader needs to understand the written recipe.** The reader explains what to do. Other participants can lead individual steps or help without knowing the language of the text. If a step calls for an invocation in a particular language, whoever speaks it must know that language.

For example, a scholar reads a recipe in Imperial and guides a smith through forging a vessel. The smith leads that check. If the next step requires a spoken oath in Demonic, a participant who knows Demonic must speak it, even if the group is working from a translated copy.

For example, the first day of **Regrowth** might read like this.

> **Day one.** Each participant spends one token. Use up the wax to model the missing limb. Follow the curve of each bone and shape every joint so it bends as it did in life.

The GM might describe a hairline crack appearing as the wax cools. You decide whether to soften the wax, reshape the joint or try another method.

### Draught of Borrowed Dawn

**There is no dose limit between long rests.** If you are below your token maximum, drink one dose to restore one token. Raise your Toxicity by one, up to three, then draw Fate. Use your new Toxicity to determine the risk.

| Dose since your last long rest | Toxicity | Gain a Mind Taint on |
|---|---|---|
| First | 1 | A negative result or a Miss |
| Second | 2 | Zero (including Wild), a negative result or a Miss |
| Third and every later dose | 3 | Any result except a Critical |

**Apply your Fate features before checking the risk.** For example, *No Worse Than That* makes a −2 count as zero. You avoid Mind Taint on your first dose with that draw, but zero still gives you Mind Taint on your second dose and every dose after it.

**A [kept Wild](#when-you-keep-a-wild) counts as zero and triggers Wild Magic.** On your first dose, a Wild triggers Wild Magic alone. From the second dose onward, it also gives you one Mind Taint.

**A Miss also gives you a Wound.** You keep the restored token. A fourth dose carries the same risk as the third. A long rest clears Toxicity. A short rest leaves it unchanged.

### Interrupting a ritual

**An interrupted ritual fails immediately**, even if the group had retries left. Apply the recipe’s failure consequences once. Time, Focus, tokens and ingredients already spent are lost. Keep unused supplies and any offering due only on success.

**An interrupted conjuration draws a Ritual Twist**, like a failed one, as soon as Begin Ritual has started it. A creature may arrive beyond the summoner’s control even if the group has yet to attempt the first step. A matching ward can cancel the Twist, but the ritual still fails.

### Ritual Magic

**Ritual Magic adds 1 to every ritual check you lead.** Foundry adds it to each distinct approach played, so whichever approach decides the check carries it. This includes an approach supplied by your helper and applies even when the step involves mundane work. Only the current step leader’s Ritual Magic applies. Reading the instructions gives no bonus to a step someone else leads. A helper still adds their own matching Mastery.

For example, you shape the wax with Lore 2 and a friend helps with Agility 1. Your Ritual Magic brings the totals to **Lore 3 and Agility 2** before Fate. If your friend plays Lore 1 instead, combine the two Lore cards first and add Ritual Magic once for **Lore 4**. Your friend having Ritual Magic as well leaves these totals unchanged.

### Copying a recipe

**Make one Manuscript check for the entire recipe.** The scribe leads. The state of the text determines the opposition. Ritual power and step modifiers have no effect on the copying difficulty. Ritual Magic gives no bonus to copying. The GM can grant advantage for the Copy Recipe skill tag.

Bring writing tools and spend one folio and ink. Allow **one hour per step in the original recipe**. A four-step summoning written in a clear hand takes four hours to copy. A one-step ward with faded ink takes one hour and could be harder to decipher. Each takes a single check.

**The scribe must understand the language they write.** If you also understand the source, you can translate it yourself. Otherwise, a helper who can read the original must translate for you in a language you both understand.

**A required translator supplies the second card.** The scribe and translator each commit one card and spend one Focus. Use one primary and one secondary between you. Resolve the same single Manuscript check. If either participant lacks a playable card or Focus, the pair cannot start the translation.

For example, your friend reads Demonic and explains the instructions in Imperial. You understand Imperial and write the new page in Valgar. You play a Lore primary and your friend supplies a Wits secondary. As the scribe, you draw Fate once from your own deck.

A success or Partial produces a reliable copy. On failure, the time and materials are lost and the copy is unusable. The original survives.

### Reusable opposition decks

Add seven ordinary challenge decks to the GM's library, **six cards per deck for 42 new cards**. The GM can use them for ritual steps or other skill checks, customise their contents and combine cards from several decks. Custom decks can be any size. Each card follows the same rule of two or three eligible approaches. Deck names and contents stay in the GM's reference.

| Deck | Use it for | Example obstacle |
|---|---|---|
| Craftsmanship | Sculpting, engraving, construction or repair | A hairline crack spreads as the material cools. |
| Healing | Treating injuries or restoring a body | The patient's breathing becomes shallow. |
| Invocation | Chanting, calling or speaking a true name | An echo repeats a syllable out of order. |
| Containment | Drawing a circle, sealing a vessel or maintaining a ward | Water seeps across the boundary. |
| Performance | Dancing, singing or keeping a ceremonial rhythm | The beat falters halfway through the refrain. |
| Communion | Contacting spirits or sharing memories | Two voices claim the same memory. |
| Endurance | Sustaining a vigil or keeping up strenuous work | Your hands begin to shake as the hours pass. |

### Setting ritual difficulty in Foundry

**Set difficulty one step at a time.** Use the **Modifier** field on each recipe step. Foundry adds that number once to every difficulty listed on the opposition card for that step. There is no overall ritual modifier. Keep the modifier and difficulties hidden from players until they commit.

The usual range is **−1 to +2**. These values guide the GM when writing a recipe.

| Modifier | When to use it |
|---|---|
| −1 | The recipe makes this step easier, such as tracing a circle along an engraved groove. |
| 0 | Use the difficulties printed on the card. This is the default. |
| +1 | The step demands extra care, such as shaping new tissue around a joint. |
| +2 | A particularly difficult step calls for exceptional precision or control, such as compelling a reluctant visitor. |

For example, suppose an Invocation card lists Lore 3 and Presence 4. Here is how three recipes would use that same card under the suggested deck assignments.

| Ritual step | Modifier | Lore required | Presence required |
|---|---:|---:|---:|
| Call a Visitor, speak the true name | 0 | 3 | 4 |
| Binding to a Vessel, seal the terms | +1 | 4 | 5 |
| One Command, enforce the agreement | +2 | 5 | 6 |

For the first playtest, keep ordinary steps at zero and raise just the demanding moments. A longer ritual already requires more card plays and risks more failures. Two grimoires can teach the same spell with different instructions, costs and step modifiers.

### Suggested ritual assignments for the GM

Read each row in step order. A number after a deck name is the recipe's existing step modifier. A deck without a number uses zero. Keep the existing costs. The deck assignments are suggestions for playtesting. For example, Regrowth uses Craftsmanship while the healer models the limb, then Healing +1 as the new tissue takes shape.

| Recipe | Opposition decks in step order |
|---|---|
| A Face Kept | Craftsmanship → Performance |
| The Ashen Skin | Containment |
| Binding of the Name | Containment → Invocation +1 |
| Binding to a Vessel | Containment → Invocation +1 |
| The Blessed Furrow | Invocation |
| Call a Visitor | Invocation → Communion |
| Circle of Containment | Containment +1 |
| The Clean Pot | Craftsmanship |
| Cleansing | Healing → Healing |
| Closing the Uninvited Door | Communion → Containment +1 |
| The Door Home | Craftsmanship → Communion → Containment |
| Hearth and Home | Containment |
| The House That Was | Craftsmanship |
| The Hushed Bell | Performance |
| The Last Knot | Containment |
| The Long Calling | Craftsmanship → Performance → Communion |
| The Long Table | Endurance |
| The Mended Seam | Craftsmanship |
| Mending | Healing |
| The Night Chart | Manuscript → Endurance |
| One Command | Invocation +2 |
| The Outcast's Road | Invocation → Endurance |
| The Quiet Ground | Containment |
| Quiet Night | Healing |
| Quieting | Communion → Endurance |
| Regrowth | Craftsmanship → Healing +1 |
| Release from Servitude | Manuscript → Containment +1 |
| The Seal of Mutual Terms | Manuscript +1 |
| The Silver Sieve | Craftsmanship |
| The Standing Offer | Communion |
| The Threshold | Containment |
| The Trial of the Empty Chair | Manuscript → Performance +1 |
| Unbinding | Communion → Craftsmanship +1 → Invocation +1 |
| Unknotting | Craftsmanship +1 |
| The Unlatched Door | Delicacy |
| The Unnamed Grave | Containment |
| The Washing of the Dead | Invocation |

### Preparing Poison spells

**Spend Focus when you prepare a Poison spell.** Pay the full cost once when you prepare it. Your approach cards stay where they are. Casting the spell costs no additional Focus.

**[RULED 2026-12-25] That Focus stays reserved while the copy waits.** A rest restores Focus only to your maximum minus the Focus held by unused Poison copies. Casting or removing the copy ends the reservation, and the Focus comes back at your next rest. Your sheet shows how much is held.

| Spell | Focus to prepare |
|---|---:|
| Slick | 1 |
| The Long Dose | 1 |
| The Grey Sickness | 2 |
| Wither | 2 |
| The Quick Dose | 3 |
| The Shared Cup | 4 |
| The Kingmaker's Draught | 5 |

**Removing an unused Poison preparation frees its spell slots without refunding Focus.** If you prepare that copy again, pay its full cost again.

For example, you draw five cards and still have 12 Focus. Preparing The Quick Dose leaves you with 9 Focus and the same five cards in hand. If you put it back in your book, you free three spell slots and still have 9 Focus.

**After a long rest, keep unused Poison preparations and free the slots held by spent copies.** You decide which copies to prepare again. Pay the listed Focus cost for each copy you prepare. Foundry never spends Focus automatically during a rest. A short rest restores Focus but leaves spent copies in their slots.

For example, you prepare two copies of The Quick Dose and cast one. After a long rest, one copy is still ready and its 3 Focus is still reserved, so with 12 maximum Focus you rest to 9. You can leave the other three slots free or spend 3 Focus to prepare a second copy.

**The Kingmaker's Draught** restores 5 Focus to the caster if the target dies while still affected by that casting, whoever or whatever caused the death. Each casting can refund Focus only once, up to the caster's maximum. If the target resists the effect completely, recovers or outlasts it, there is no refund.

For example, an ally defeats the affected target while you have 9 of 12 Focus. You recover 3 Focus, bringing you back to 12.

### Automatic monster saves

**Starting tokens are a guideline for the GM.** Give ordinary creatures **0 tokens**, exceptional creatures **1 token** and particularly powerful bosses **2 or 3 tokens**. The GM can adjust the number on the NPC sheet. Creatures that share an approach deck profile can have different token counts.

**When combat ends, each participating creature automatically recovers its full Focus and token allowance.** This includes creatures controlled by players. A boss with a maximum of 7 Focus and 2 tokens recovers to those values even if it spent both tokens. Foundry shuffles the creature’s hand and discard pile back into its approach deck, then deals a fresh hand for free. If the deck is smaller than the hand limit, the creature draws every available card once. Resolve drawn Mind Taint as usual. Stop when no eligible card remains, even if a slot stays empty.

Player characters keep their approach hands when combat ends and still recover Focus and tokens through the usual rest rules.

Foundry uses the same rules for all creatures, whoever controls them. Check the creature’s Focus first. With one Focus it can play a single card. At zero Focus or with no playable cards, it still draws Fate, and only a kept Critical saves it.

Compare eligible halves by how far each is above or below its own difficulty after bonuses and before Fate. With one Focus, play the best single half. With two or more Focus, consider both single halves and legal pairs. If a single half meets its difficulty, play just that card. Otherwise, if Focus permits, add a second card if it improves the score against an eligible difficulty or provides a useful benefit. Spend one Focus per committed card and refill for free.

For example, an ancient demon faces a Might 4 save. Its Might 3 primary falls short. It adds a Lore 1 secondary with Advantage. The demon still has Might 3, but it draws two Fate cards and keeps the better one. Against Might 3 it plays the primary alone and still draws Fate.

Leave the second card in hand if its only contribution would be a benefit that changes nothing. A second source of Advantage adds no draw. Steadfast needs disadvantage to remove. Decisive helps only if the monster can obtain a Partial and the upgrade would improve the outcome.

**If a creature fails a save and a token's +2 would reach a difficulty, Foundry automatically spends one of the creature’s own tokens if available.** A creature that played no card has nothing for the +2 to reach. A kept Fate Miss always applies the full effect and leaves the token unspent.

For example, a demon with one token fails a save against a trap. The listed relief halves the damage and prevents capture. Foundry spends the token and applies that relief. If the demon played Decisive, the same token buys a full success instead.

## Starting resources for the first playtest

**You begin play with 16 approach cards.** Start with 13 shared cards, add two from your occupation and one from your first Way.

Twelve shared cards have named approaches. Each of the six approaches appears four times across their 24 halves, once at each value in each position. The thirteenth card is **Inspiration** (Versatile 1 / Versatile 1). Its flexible halves are outside these counts.

| Approach | Primary values | Secondary values |
|---|---|---|
| Might | 1 and 2 | 1 and 2 |
| Agility | 1 and 2 | 1 and 2 |
| Shadow | 1 and 2 | 1 and 2 |
| Wits | 1 and 2 | 1 and 2 |
| Lore | 1 and 2 | 1 and 2 |
| Presence | 1 and 2 | 1 and 2 |

Of the twelve halves worth 1 in the table, **one grants Advantage, one grants Steadfast and one grants Decisive**. The other nine and all starting halves worth 2 give only their printed score. Inspiration keeps Versatile on both halves, separate from those three benefits.

**Each title appears once in the shared deck.** Keep Inspiration and the other nine existing titles with their artwork. Add three new titles with original artwork.

**You start with the 13 shared cards.** **[RULED 2026-12-25]** The occupation and the first Way are levelling: they are nodes on the advancement graph, taken at creation. Your occupation adds two cards, bringing the deck to 15. Each occupation grants a fixed pair of extra copies from the shared deck that reflect the work you do. For example, a miner's extra cards can favour Might without giving every starting character a deck weighted towards Might.

### Your first Way

Spend your first level during character creation. Foundry adds the card for your chosen Way as your sixteenth approach card. You keep all 15 cards you already have.

You start with **12 Focus** regardless of your opening hand size.

| First Way | Approach card | Opening hand | Starting Focus |
|---|---|---:|---:|
| Strength | Set Against It | 4 | 12 |
| Shade | The Quiet Way | 4 | 12 |
| Mind | The Long Study | 5 | 12 |
| Faith | The Words | 5 | 12 |

**Each first Way card has two halves worth 2.** Neither half grants a benefit.

| Card | Primary | Secondary |
|---|---|---|
| Set Against It | Might 2 | Presence 2 |
| The Quiet Way | Shadow 2 | Agility 2 |
| The Long Study | Lore 2 | Wits 2 |
| The Words | Presence 2 | Lore 2 |

**Every half in your starting deck has a printed value of 1 or 2**, including both occupation cards. Only cards gained through levelling can have a printed 3. You can still reach Might 4 at character creation by combining a Might 2 primary with a Might 2 secondary from another card, even before bonuses and Fate.

**The base approach hand holds four cards.** Entering Mind or Faith adds one slot each. A character who has entered both Ways can hold six cards, the maximum. These slots give you more choices without increasing Focus. Other advancement nodes can raise your maximum Focus.

Track how often players choose one or two cards and when they run out of Focus during an expedition. Include checks, saves, assistance and ritual steps.

### Starting deck approved for playtesting

Use one copy of each card below, then add the two cards from your occupation and the card from your first Way. The three titles marked **(new)** need original artwork.

| Card | Primary | Secondary |
|---|---|---|
| Set Your Feet | Might 2 | Presence 1 |
| Heave | Might 1 | Agility 2 |
| Break It | Wits 2 | Might 1 · Decisive |
| Nimble Fingers | Agility 2 | Shadow 1 |
| Keep Your Footing | Agility 1 · Steadfast | Might 2 |
| Out of the Light | Shadow 1 | Wits 2 |
| Sharp Eyes | Shadow 2 | Wits 1 |
| Soldier's Learning | Lore 1 | Presence 2 |
| The Loud Voice | Presence 2 | Lore 1 |
| A Borrowed Name (new) | Presence 1 | Shadow 2 |
| Read the Signs (new) | Wits 1 · Advantage | Lore 2 |
| The Mender's Hand (new) | Lore 2 | Agility 1 |
| Inspiration | Versatile 1 | Versatile 1 |

### Occupation pairs approved for playtesting

The two columns below list whole cards. You can play either half of either card.

| Occupation | First card | Second card | Example at the table |
|---|---|---|---|
| Acolyte | The Loud Voice | Read the Signs | Interpret an omen and address a frightened congregation. |
| Caravan Guard | Sharp Eyes | Keep Your Footing | Spot a loose plank while crossing a narrow bridge. |
| Card Sharp | Nimble Fingers | A Borrowed Name | Palm a card and bluff your way past a suspicious host. |
| Forester | Out of the Light | Sharp Eyes | Follow a trail without being seen. |
| Guild Apprentice | Break It | The Mender's Hand | Find the fault in a jammed winch and repair it. |
| Hedge Healer | The Mender's Hand | Read the Signs | Recognise a fever and prepare a remedy. |
| Miner | Break It | Set Your Feet | Find the seam in a rock face and split it. |
| Porter | Heave | Set Your Feet | Shoulder a heavy crate on a steep stair. |
| Sailor | Keep Your Footing | Heave | Haul in a line on a pitching deck. |
| Soldier | Soldier's Learning | Set Your Feet | Recall a drill and steady the ranks. |
| Street Urchin | Out of the Light | Nimble Fingers | Slip through a crowd and lift a key. |
| Vintner | The Loud Voice | Inspiration | Improvise a sales pitch for a doubtful buyer. |

**The Hedge Healer starts with Lore Mastery.** Combine the primary on The Mender's Hand with the secondary on Read the Signs for Lore 4. Lore Mastery adds one to the combined score, giving **Lore 5 before Fate**. The Advantage benefit on Read the Signs belongs to its unused Wits half.

### Occupation tags approved for playtesting

Each occupation grants its listed tag at character creation. The examples show how to explain its relevance to the GM, who decides whether it grants advantage.

| Occupation | Skill tag | Example |
|---|---|---|
| Acolyte | Religion | Recognise a temple's funeral rites. |
| Caravan Guard | Caravan Travel | Judge where a convoy can safely stop in a tunnel. |
| Card Sharp | Gambling | Spot a marked deck. |
| Forester | Woodcraft | Follow tracks through wet undergrowth. |
| Guild Apprentice | Crafting | Identify why a gear keeps slipping. |
| Hedge Healer | Medicine | Recognise the symptoms of a familiar illness. |
| Miner | Mining | Spot signs of a failing tunnel support. |
| Porter | Hauling | Balance an awkward load for a steep descent. |
| Sailor | Seamanship | Read a change in the current. |
| Soldier | Soldiering | Recognise a patrol's signals. |
| Street Urchin | Streetwise | Find someone who trades in rumours. |
| Vintner | Trade | Judge what a buyer will pay for a cask. |

## Growing your approach deck

When a level grants an approach card, Foundry adds it to your deck. You keep the cards you already have. Your hand size and Focus change only when a reward says so.

**Pruning is a separate reward.** When you earn a card prune, for example through **Forgetting** in the Way of Oblivion, you can choose one eligible card to remove from your action deck or your approach deck. If you have two copies of a card, removing one leaves the other in play.

**Player characters must keep at least 12 cards in each deck.** The approach deck uses the same minimum as the action deck. Count each deck separately. You can prune a 13-card approach deck down to 12, even if your action deck is already at 12. Monster decks are exempt.

For example, gaining your first new approach card after character creation takes your deck from 16 to 17. Later, you can spend a prune to remove one copy of Heave and return to 16. If you prune an action card instead, your approach deck stays at 17.

### Advancement cards approved for playtesting

These eleven cards keep their existing titles, artwork and advancement nodes. Each approach has one card with a primary worth 3 and a secondary worth 1. The other five cards offer two halves worth 2, with a benefit on one half.

| Advancement | Card | Primary | Secondary |
|---|---|---|---|
| Infantry | Shoulder to It | Might 3 | Might 1 |
| Executioner | The Reputation | Presence 2 · Decisive | Might 2 |
| Gladiator | Feet Under You | Agility 3 | Might 1 |
| Thief | Pockets | Agility 2 | Shadow 2 · Advantage |
| Scout | Dead Ground | Shadow 3 | Wits 1 |
| Duellist | Read the Room | Presence 2 | Wits 2 · Advantage |
| Blood Magic | What a Body Is | Lore 3 | Lore 1 |
| Elemental Magic | The Shape of It | Wits 3 | Lore 1 |
| Spiritualism | Owed and Owing | Presence 2 · Decisive | Shadow 2 |
| Vows | Kept Faith | Lore 2 · Steadfast | Presence 2 |
| The Calling | The Petition | Presence 3 | Lore 1 |

## The main balance question

**When both difficulties are visible, why spend a card on a different approach?** With one shared Fate result, whichever approach needs the smaller boost will always do at least as well. Adding a weaker second route cannot improve the chance of success.

Hidden opposition gives mixed plays a reason to exist. Matching cards give strength against a known obstacle. A useful secondary effect can also make a mixed play worthwhile. Test these situations before adding another rule or a second Fate draw.

## Foundry implementation outline

Use the [execution plan](approach-cards-v0.1-plan.md#implementation-order) for sequencing. Each number below identifies a group of acceptance tests.

**Start with newly created characters.** Update the shared Foundry catalogue and character creation rules. Leave existing characters and their decks untouched. Skip conversion of old character cards, occupation rewards, tags and pruning history. The tests below use characters created under the revised rules.

1. Give each approach card a primary and secondary. Start with the [existing card catalogue](reference/skills.md), preserving card names, artwork and advancement links.
   - Verify that all 13 titles in the shared deck are unique. Retain the ten existing illustrations. Generate the three new illustrations with `npm run art` and validate them through the existing artwork gate.
   - For each approach, check that each position has exactly one 1 and one 2 and that the two 2s can be played together from different cards. Excluding Inspiration, verify that the only benefits are one Advantage, one Steadfast and one Decisive, each on a half worth 1.
   - Update each occupation's two card grants using the shared catalogue. Check that each occupation brings the deck to 15 cards and every starting half has a value of 1 or 2. Rebalance **Set Your Feet**, currently Might 3, including the copies granted to Soldiers, Miners and Porters.
   - Keep the existing first Way grants. Check every occupation and Way combination for a 16-card deck, with exactly one copy of the chosen Way card. Verify each opening hand leaves all 12 Focus available. Test Mind and Faith in either order for a six-card hand limit.
   - Convert every copy of Inspiration to Versatile 1 / Versatile 1. Remove its special draw and the prompt to return a card. Check all 28 player card titles against the approved tables, including the 11 later advancement grants. Review monster decks separately.
2. Reuse the combat tray's two-half selection. Show the selected approach totals, their bonuses and any visible difficulties. Keep hidden opposition concealed until commitment.
   - Show the current objective, stage number and total stage count in the player tray. Remove the preview of later objectives. Keep the full sequence in the GM session. Check player sheets, shared scene data and reconnects for premature reveals.
   - Store the exact failure consequence in the private GM session. Omit it from opening chat, player sheets, grimoire copies and shared scene data. Reveal it only when the challenge ends in failure. Verify that retries, token decisions, Partials and completed successes keep it hidden. Preserve the separate effect and relief text on personal saves.
   - Keep all player instructions available on readable ritual recipes, including copied grimoire pages. Keep deck references, hidden modifiers, GM hints and private notes out of the player copy. Verify that copying preserves the recipe edition and its private resolution details for the GM.
   - Resolve [Copy Recipe](#copying-a-recipe) as one Manuscript check for the complete text. Use the original stage count for hours only. With the same Manuscript card, verify that a one-step recipe and a four-step recipe have identical copying difficulties, even with different ritual modifiers. Preserve those modifiers for performing the copied ritual. Test that a Partial grants one reliable copy and a failure leaves the source intact.
   - When the scribe needs a translator, confirm the source, shared and output languages before spending supplies. Check that both characters can contribute. Require the translator’s accepted card at commitment and recheck both participants’ Focus. Test solo translation, a shared third language, no common language, a withdrawn offer and an exhausted translator. A successful translation must preserve the recipe edition and set the page’s language to the chosen output language.
   - Keep the shared failure count and allowance visible. Warn when the next failure would exceed a finite allowance, including zero. Repeat the warning beside Accept failure without adding a confirmation dialog. Test a retry, a later stage, a paid Partial, a kept Fate Miss and an unlimited challenge. Never show the warning for unlimited attempts.
3. Replace Push and the flat assistance bonus with one shared second-card slot. Show the owner of each card and let the lead swap or decline offers. Keep saves personal.
   - Keep the lead’s and accepted helper’s descriptions available to the GM when resolving failure. Let the GM decide whom the consequence affects. Verify that accepting help never automatically duplicates a penalty on the helper or reveals the hidden consequence early.
   - When a save is called for a helper, withdraw their uncommitted offer before presenting the save. Clear its card, bonuses and draw effects from the lead’s preview. Preserve other offers. Reject a stale Commit without spending resources, revealing opposition or proceeding solo. If the check was already committed, keep it resolved and use the helper’s remaining resources for the save.
   - Test an offered card as the helper’s only playable card with one Focus left, a selected offer, simultaneous Commit and save requests, and a pending save reopened after disconnect. Allow a fresh offer after the save. Never restore the old offer automatically.
   - When the lead receives a save before commitment, clear the lead’s selections and all offers for that attempt, including any accepted offer. Notify the helpers and reject stale commits. Preserve the opposition card and its visibility, stage, failure count and paid costs. Test a retry, an interrupted ritual, and reconnecting during the save. After resolution, allow fresh choices only if the step remains active. Never reset a committed attempt.
   - Remove Focus costs and Focus limits from opening draws and refills for players and monsters. Fill available slots before a check or save and after each attempt. Preserve unplayed cards and reshuffle the discard when needed. Test a free refill after the final Focus is spent and a full hand at zero Focus.
   - Give Body Taint and Mind Taint the same draw effect. Apply 1 damage ignoring armour per copy drawn, discard it and replace it from the same deck for free. Preserve the normal reshuffle rules for each deck. Exclude resolved copies until the refill ends and stop if no eligible cards remain. Test consecutive copies, a deck containing only Taint, an action replacement that is a Wound and an approach replacement that is Doubt. Include opening hands, Refresh and approach refills at zero Focus. Update both card descriptions and the draw message.
   - For a Cleansing Draught, collect all unbound Taint across the drinker’s action and approach piles, counting each physical card once. Select one card uniformly at random from the combined pool. Test mixed piles, a single eligible card and no eligible cards. Preserve bound cards and Signs of Corruption. Keep full Cleansing separate.
   - Count Doubt toward the hand limit. Keep it in place during refills and Refresh. Test a hand full of Doubt on both a check and a save, including the option to spend a token on the failed save.
   - For Doubt placed directly in a player’s or creature’s hand, use empty slots before displacing playable cards at random. Never displace existing Doubt. Test two incoming Doubt cards with one empty slot. Only one approach card should go to discard. Clear any selection or offer that depended on it and recalculate the preview. Do not spend Focus or trigger a replacement draw. Doubt sent straight to discard leaves the hand untouched.
   - Once every slot contains Doubt, send all remaining incoming Doubt to the approach discard pile. Test both a full hand of Doubt and a batch that fills the last slot and leaves one extra. Verify that players and monsters retain every copy without exceeding the hand limit, spending Focus or forcing an immediate reshuffle.
   - Give the GM an End Scene action for all participants. Separate it from ordinary draws and map changes. Discard held Doubt before refilling for free, even at zero Focus. Test an empty deck with only the discarded Doubt available. It should return to hand and stay there without another discard or redraw.
   - On a short or long rest, remove one unbound Doubt if present across the approach hand, draw pile and discard pile. Keep the existing Wound recovery separate. Offer the GM removal by source when the story resolves that cause, using the card’s source when recorded. Refill any vacated hand slot for free. Test multiple sources, no Doubt, a short rest, and a reshuffle after removal. End Scene and the creature’s post-combat shuffle never permanently remove Doubt.
   - Show each contributor's cost before Commit. Validate available Focus for everyone before spending any cards. Charge the owners once, even on failure. Test one and two cards, accepted and declined offers, a lead with one Focus and a helper, and a lead with zero Focus. Include ritual steps and copying. Restore Focus on short and long rests.
4. Use the same resolution for checks, saves, ritual steps and copying. Check each contributor's conditions and equipment drawbacks against their own selected halves before revealing hidden opposition. Combine the relevant effects, card benefits and circumstances into one suggested draw mode. Recalculate the suggestion when the lead changes or declines an offer. Allow a player override before **Commit**, including when an attack prompts a player to save. Skip the prompt for a fully automatic monster save. Resolve the final mode exactly once without a GM confirmation dialog. Show the final mode, scores and kept Fate result in chat. Make sure a simultaneous offer or reconnect cannot spend a card twice.
   - Use the current lead’s Fate deck and Fate-modifying features for the shared draw. Test both assignments of primary and secondary with No Worse Than That on the lead, then on the helper alone. Preserve the helper’s card benefits, Mastery, equipment and relevant conditions. Leave the helper’s Fate deck and discard pile untouched. If another participant leads a retry, use the new lead’s deck.
   - Preserve the reshuffle when any drawn card is a Miss or Critical, even if discarded. Test a discarded Miss with advantage, a discarded Critical with disadvantage, and both specials together. Verify one reshuffle after the draw and apply only the kept card to the outcome. A Wild alone never triggers a reshuffle.
   - Remove every drawn temporary Critical or Miss before reshuffling, including an unused Blessed Critical under disadvantage and an unused Cursed Miss under advantage. Test drawing both temporary cards together. Remove both, reshuffle once and retain the permanent Miss and Critical.
   - In the shared Fate draw, trigger Wild Magic once if the kept card is Wild. Test a single Wild, two Wilds and a Wild paired with +1 or −1 in either order under both advantage and disadvantage. Confirm the shared draw for two approaches never duplicates the trigger. Keep deck reshuffling and temporary card removal separate from Wild Magic.
   - Break a tie between Wild and an effective zero after applying Fate features. Test both draw orders with a printed zero and with a −2 changed to zero by No Worse Than That. Advantage keeps the ordinary card and skips Wild Magic. Disadvantage keeps Wild and triggers Wild Magic once. Both add zero to the score.
   - For a GM call or an automated effect with several targets, issue all affected characters’ save requests together. Preserve each character’s own queue. Apply each result once to its intended target. Test a burst trap and a GM call with players responding out of order. A committed check, delayed response or closed prompt for one character must leave the others free to resolve their saves.
   - Queue an incoming save behind a committed check for the same character. Finish the check and any token decision exactly once before opening the save. Read the updated hand, Focus and tokens at that point. Test spending the last token on a Partial, keeping it by accepting failure, and reconnecting while the check decision is pending. Keep Refresh and the draught unavailable from the moment the save is called.
   - Keep pending player character saves available in the tray for the player and GM. Closing, timing out or disconnecting must never select a card or accept a failure. Resume at the current decision, including token relief with an empty hand. Test a reconnect and simultaneous GM and player responses. Resolve the save once without repeating draws, costs or effects.
   - Hide Refresh in the save prompt and reject Refresh requests for that character while a save is pending, including when the prompt is closed. Verify that normal replacements still work and that Refresh remains available in challenges after the save.
   - Offer Accept full effect before commitment. Only an explicit choice triggers voluntary failure. Apply the full effect once without playing cards, drawing Fate, refilling the hand or offering token relief. Test separately from closing the prompt, a save with no cards (Fate is drawn and only a Critical saves) and accepting an ordinary failure after Fate.
   - Keep unmatched halves selectable on saves. If neither half matches, spend the committed cards and resolve Fate normally. Test a Critical, an ordinary result with and without a token, Decisive and a kept Miss. An unrelated approach can never meet an unlisted difficulty, even with Mastery or a high numerical Fate card.
5. Move the hidden opposition draw ahead of player commitment. Let the GM select a face or draw randomly, then keep or replace it for a retry. Remove challenge rounds and passes. Keep the Refresh picker, charge one token per exchange and remove its Focus cost and Focus-based selection limit. Reuse End turn for voluntary checks during combat.
   - Keep One-step check in the GM menu. Require two or three distinct approaches with explicit difficulties. Store the options in the private GM session and remove them from player-visible stage labels and scene data until commitment. Test the reveal with a connected player and confirm personal saves still show their difficulties up front.
   - Revise all 36 opposition cards in the seven existing decks. Add six cards in each of the seven new decks to the same Foundry library and GM deck editor. Verify 78 cards across 14 supplied decks. Give every card two or three explicit approach difficulties. Review the printed values across the catalogue for a majority of 3s, 4s and 5s, with occasional 2s, 6s and 7s. Remove the fallback that admits every approach at the base difficulty.
   - Add a GM-only hint field to the opposition card editor. Write a hint for all 78 supplied cards. Show the selected card's hint to the GM before commitment, separate from suggested trouble. Keep hints out of player-visible data, chat and results. Test with a connected player before and after the reveal.
   - Retain the suggested complication on each opposition card. On a Partial, keep the resolved card's suggestion and the optional Draw Twist control available to the GM, including after the last stage. Never apply a complication or draw a Twist automatically for a Partial. Skip this prompt for a full success, including one granted by Decisive.
   - On a kept Critical, announce success and remind the GM to grant a narrative benefit. Test that a Critical with no matching approach still advances one stage and grants no automatic resource refund.
   - **[RULED 2026-12-24] No manual Spend Ward.** A ward is spent only by the Ritual Twist it cancels, which the GM draws by hand after a Partial. Verify that a matching draw spends the ward once and that nothing else can.
   - Validate the two or three eligible approaches in the GM card editor. Keep the existing per-step Modifier field with a default of zero. Show the usual range of −1 to +2 as guidance. Test that the modifier changes only the listed difficulties on that step, that an unlisted approach cannot win numerically and that the limit leaves deck size and personal saves unchanged.
   - Rewrite ritual steps as instructions for the participants. Preserve timing, roles, materials, costs and prerequisites. Remove explicit approach lists from player-facing recipes and stage prompts. Check that the opposition cards, clues and possible consequences fit each activity. Verify that Foundry reveals eligible approaches and difficulties only after commitment.
   - Keep the participants selected at the start for the full ritual. Restrict step leads and helpers to that group. Test a participant who helps once and still pays for every missed night, an outsider offering help midway, a change of step leader and a retry without duplicate sleep or strain costs. Treat a participant leaving as an interruption.
   - Label the GM’s ritual confirmation **Begin Ritual**. Show the planned participants, reader, materials, wards and costs alongside a warning about interruption. Keep setup reversible until the start succeeds. On cancellation or a failed start, leave supplies and prepared wards intact and release any participant locks.
   - Track the ritual start separately from card commitment. Test interrupting a conjuration immediately after Begin Ritual, before any approach card is committed. Resolve the usual failure and ward effects even if the opening step has no ingredients. Leave Copy Recipe separate.
   - Consume only the current step’s ingredients when it begins, including the first step on Begin Ritual. Track consumption per step separately from token payments and Focus. Verify that retries, reconnects and repeated requests cannot consume ingredients twice. Test an early interruption, a later step using the same ingredient, reusable implements and an offering due only on success.
   - Show each participant’s sleep and strenuous costs before Commit. Update the preview if the lead changes. Allow a Draught of Borrowed Dawn before commitment. Check everyone can pay, then charge both costs together on the first attempt before Fate. Use the remaining tokens for any Partial. Test a retry with a different lead and a reconnect without repeating fixed costs.
   - Block the Draught of Borrowed Dawn from commitment through the final result of a check. For saves, block both the draught and Refresh as soon as the save is called, including before card selection, during automatic failure and while a token decision is pending. Enforce this in the tray and on direct item use. Test closing and reopening either prompt, reconnecting and GM resolution. Restore access once all pending saves are resolved and the character is otherwise free to drink.
   - Keep Toxicity as a single condition capped at 3. Show the risk for the next dose before drinking. Verify that a fourth dose still restores one token below the maximum, a Miss adds one Mind Taint and one Wound, and a Critical avoids both. Test that Toxicity persists through a short rest and clears on a long rest.
   - Use the signed Fate value after applicable features for the draught’s risk. Preserve special card effects. Avoid the damage calculation’s zero minimum, which would hide an unmodified negative draw. Test a −2 with and without No Worse Than That at each Toxicity level. The feature changes only the first dose’s outcome and never cancels a Miss.
   - Treat a kept Wild as zero for the draught’s risk and include it in the second-dose warning. Use the existing Fate draw to trigger Wild Magic exactly once for that card. Test a Wild at Toxicity 1, 2 and 3. Expect Mind Taint at 2 and 3 only, with no Wound from the dose.
   - Show who is short and by how many tokens before commitment. Allow a draught or an eligible change of lead before resolving the shortfall. If any cost remains unpaid, apply [interruption](#interrupting-a-ritual) once. Take no new tokens, cards or Focus from anyone and draw no Fate for the step. Preserve earlier costs. Test an uncovered group cost, a lead change that resolves strain, and a lead change that leaves a missed sleep cost unpaid.
   - Start the next step automatically when a success, Critical or Partial is settled. Wait for any pending token decision. A retry keeps the current step. Verify that upgrading a Partial with Decisive or resolving a complication cannot advance twice. On final success, complete the ritual without starting another step.
   - Route Interrupt working and an unmitigated concentration failure through the same ritual failure handling. Reveal the recipe’s failure consequence once, release participants and retain costs already paid. Test an interruption with retries remaining, an unspent offering and a failed conjuration with and without a matching ward. Verify that closing the resolved challenge cannot repeat the consequence or summon a second creature.
   - Preserve the existing restriction on starting rituals during combat. If combat begins during a ritual, keep the current step, participants and paid costs. Reuse End turn for everyone maintaining the ritual. Test a prompted save, a defending nonparticipant, combat ending with the ritual intact and the GM interrupting the ritual. Advancing combat alone must never resolve a ritual step or charge its costs again.
   - Let the GM use the normal ritual check flow during combat when the recipe’s timing permits. Test a final step completed during combat, a retry allowed by the GM and an hour-long step maintained across several rounds. The ritual check is part of maintaining the ritual. It requires no additional turn. Keep any unfinished ritual in progress when combat ends.
   - During combat, exclude ritual participants from reaction choices and automatic spending of reaction cards or spells, including Hold to the Bargain. Keep prompted saves, token relief and independent item or condition triggers available. Test that defenders outside the ritual can still react and that this restriction ends when combat or the ritual ends.
   - Reuse the GM’s Call for saves prompt for ritual concentration. Damage alone must leave the ritual running. Resolve the injured participant’s personal save separately from stage attempts. On success or token relief, preserve progress and paid costs. On an unmitigated failure, interrupt the ritual once, regardless of the remaining stage failure allowance. Test a kept Fate Miss, zero Focus with token relief and a pending save. Preserve existing automatic saves for creature control.
   - When a ritual participant loses Health, call for concentration automatically and use the same Presence and Wits difficulties as creature control. Verify that a fully blocked hit causes no concentration save, losses of 1 and 4 Health offer Presence 3 or Wits 4, and a loss of 5 or more offers Presence 5 or Wits 6. Do not combine separate hits.
   - Check the designated reader’s understanding against the language of the page in use. Allow other participants to lead or help on individual steps. Keep any required spoken language in the step instructions across translations. Test a reader with Ritual Magic guiding a different lead who cannot read the page and a translated ritual with a spoken invocation.
   - Apply the lead’s Ritual Magic once per distinct approach total, including an approach supplied only by the accepted helper. Test matching and mixed approaches, mundane ritual steps, both characters having the feature and only the helper having it. Preserve the separate Copy Recipe challenge as a non-ritual check.
6. Test single halves, matching pairs, mixed pairs, assistance, stacked Mastery, no eligible approach, empty hands, paid outcomes and Fate Misses. Test each benefit alone, combined and duplicated. Verify that two Versatile halves can match or differ on a solo check, an assisted check and a personal save. Apply Decisive after resolving the source of a Partial and before reporting the outcome. Test that a successful pact skips the token prompt and a kept Fate Miss bypasses both options. Compare Focus use over a full expedition.
7. Change the Hedge Healer's occupation grant from Shadow Mastery to Lore Mastery. Verify that two Lore halves from the same healer receive the bonus once. Remove the training prompt, its rating increase and automatic tag grants derived from training. Verify that each of the twelve occupation nodes grants exactly its listed tag. Keep origin knowledge as background without an automatic advantage. Grant predefined tags from nodes and let the GM add free-text tags on character sheets.
8. Remove training requirements from equipment bonuses. For checks and saves, offer one optional item per equipment group per participant. Keep the GM’s ruling conversational. Attach the helper’s selections to their offer. Apply only the accepted helper’s items alongside the lead’s. Recalculate when an offer changes or is declined.
   - **[SUPERSEDED 2026-12-25]** Use the bonus groups for approach bonuses, one item per group for the whole attempt ([equipment bonuses](#equipment-bonuses)). Assign each item to exactly one group, including enchanted items. Preserve existing combat and feature groups. Test that a single contributor cannot stack two items from the same group, even across two cards. Verify that different groups can combine and that a helper may use the same group as the lead.
   - Set ordinary tools to +1, including Lockpicks, Smith’s Tools, Jeweller’s Loupe, Climbing Rope, Healer’s Kit, Repair Kit and Hunting Traps. Retain the Lantern’s +1. Use the printed bonus of +2 or higher for exceptional or magical tools. Verify the values on the item sheet and in the result.
   - Replace The Kit’s old difficulty adjustment with +2 Shadow for physical obstacles in the equipment entry, Burglar signature description and title guide. Test that the bonus applies once to a matching Shadow play and leaves all difficulties unchanged.
   - Replace the Healer’s Kit’s “Normal 5” text with the [treatment rule](#treating-a-wound). Use the one-step challenge flow with Lore 4 or Agility 4. Require the kit on both routes and apply its +1 to either approach. Set the failure allowance to zero. Track the attempt on the patient, regardless of outcome. Test both routes, a Partial, an accepted failure and a kept Fate Miss. Verify that a second healer cannot retry after a failed attempt and that the first healer can still treat a different patient. Use the existing Wound removal function once per successful treatment.
   - Reset the treatment limit for the resting patient on a completed long rest. Preserve the existing removal of one Wound during that rest. Test that a short rest, another character’s long rest and a scene change leave the limit unchanged.
   - **[SUPERSEDED 2026-12-25]** Each item keeps its bonus group: Tool for Smith's Hammer, Smith's Tools and the Travelling Cloak; Station for Gaming Set, Fine Clothes, Signet Ring and Guest Token of Echterhof; Power for Holy Symbol and Pilgrim's Token; Wonder for Dreamwort Tin and Token of the Soot Club. Remove the training requirements from Gaming Set and Smith's Hammer.
   - **[SUPERSEDED 2026-12-25]** No cap but the groups. Preserve each item’s other effects and triggers. Verify that Fine Clothes and a Signet Ring, both Station, offer a single +1 Presence bonus between them, and that the Token of the Soot Club keeps both its +1 Might and its existing curse.
   - Record the Great Helm’s Wits disadvantage in the item data and update its text to cover checks and saves. Test mixed approaches, a Versatile half assigned to Wits, an accepted or withdrawn helper, another worn item selected for its bonus and a GM override. With the helm as the only modifier, Steadfast changes the suggested draw to Normal.
   - Keep advantage and disadvantage separate until Steadfast has been applied. Test both together with and without Steadfast. Expect Advantage with Steadfast and Normal without it. Check a helper supplying Steadfast, a personal save and a GM override.
   - Test two items of different groups stacking on one approach and two items helping different approaches. Verify that a solo two-card check or save applies each selected bonus once. Equipment alone cannot prevent automatic failure when no card can be played.
9. Remove the separate **Prepare** action and its prompts. Let the GM resolve risky preparation as a separate check without losing the current stage or revealing its hidden opposition.
10. Remove numerical motivation ratings and the **Net motivation** field. Use the existing advantage and disadvantage controls for social checks.
11. Keep existing Secrets and their sharing permissions. Remove spent status, consumption, automatic advantage and the Secret picker from checks. Preserve previously spent Secrets as readable records.
12. Give ordinary monster decks numerical primary and secondary halves. Allow exceptional monsters to carry benefits on specific halves without granting them to every creature that shares the same deck profile.
    - Keep the default NPC token count at zero. Assign one token to selected exceptional creatures and two or three to particularly powerful bosses in the bestiary. Keep the GM’s override on the NPC sheet. Test that two creatures with the same approach profile can have different allowances and that editing one leaves the other unchanged. No new creature classification is required.
    - Expose Maximum Tokens beside the current token count on the NPC sheet, using the existing maximum field. Set both values when assigning a creature’s starting tokens. At combat end, restore participating NPCs to their individual Focus and token maxima without applying other rest effects. Test zero tokens, a depleted boss, a GM override and a player-controlled creature. Verify that player characters and uninvolved creatures retain their current Focus and tokens.
    - At the same combat end, combine each participating creature’s approach draw pile, hand and discard pile. Shuffle once and deal up to its hand limit without spending Focus. Test a depleted deck, a deck smaller than the hand limit, duplicate titles and a controlled creature. Verify that every physical copy appears exactly once across all three piles. Leave player hands and nonparticipants’ piles unchanged.
    - Store Doubt in the affected creature’s own approach piles. Count it toward the hand limit, exclude it from automatic card selection and apply the usual End Scene rule. Include every copy in the post-combat shuffle. Test a full hand of Doubt with and without a token, a redraw after combat and two creatures sharing a deck profile when only one receives Doubt.
    - Use the existing private deck mechanism for Body Taint before adding it to a monster’s action discard pile. Preserve its current intent and any Wounds. Keep Mind Taint in the creature’s own approach piles. Resolve Taint during the draw, once per copy per refill, including replacement intents. Test two monsters sharing an action deck when only one gains Taint, a wounded monster with a private deck and consecutive Taint draws followed by a normal intent.
    - Check for Signs of Corruption whenever a character or monster gains Taint. Count each card once across that individual’s action and approach piles. Test a mixed total of three, gaining several cards at once, no duplicate condition on a fourth card, persistence through combat cleanup and removal of a single Taint, and a full Cleansing with bound Taint remaining.
13. Automate all creature saves, including those of player-controlled creatures. Compare each eligible approach against its own difficulty. Test a sufficient single card, a higher score, a useful benefit with no score increase, and a duplicate or unusable benefit. Verify that the monster spends one Focus per committed card and refills for free. Test zero and one Focus. When one effect targets both a character and their controlled creature, prompt the player for their character and use the monster rules for the creature. Test both target orders and verify that each save uses its own resources exactly once. Test the creature as the only target as well. Never prompt for its cards or draw mode. Preserve the controller’s choices on the creature’s combat turn.
    - On an eligible failed save, spend exactly one of the creature’s tokens automatically when relief improves the outcome. Never prompt the GM or controller for this choice. Test ordinary failure, no playable cards, zero Focus, Decisive, a kept Fate Miss, success, no tokens and no useful relief. Confirm that the controller’s tokens stay untouched and player characters still choose whether to pay.
14. Keep approach card grants and pruning separate. Use the existing action deck minimum for both player decks. Count all owned approach cards, including cards in hand and in the discard pile. Check the limit when offering a prune and again before removal. Test that going from 13 to 12 is allowed, going from 12 to 11 is blocked, and smaller monster decks still work. Test that gaining a card grows the deck without a replacement prompt, that pruning removes only the chosen copy and that repairing advancement rewards preserves the removal.
15. Use Mastery consistently in the rules, sheets, advancement previews and chat. Preserve every existing grant, including multiple copies from one node. Apply each feature once to its owner's matching approach total. Test a single card, matching halves, mixed approaches, assistance and saves. Check that Groundwork grants two copies of Wits Mastery and Bare Hands grants two copies of Agility Mastery without prompting for a card upgrade.
16. Replace the approach card cost on all seven Poison spells with the listed Focus cost. Check available Focus and slots before preparing the first copy or adding another. Charge once per new copy and leave the hand, deck and discard pile untouched. Casting and unrelated updates cost no additional Focus. Update the spell sheets, chat and spell reference.
    - On a long rest, remove only spent Poison copies and release their slots. If none remain, mark the spell unprepared. Preserve unused copies without charging Focus. Keep the existing long rest recovery for other spells.
    - Test unused, partly spent and fully spent preparations across short and long rests. Removing an unused copy must release its slots and leave Focus unchanged. Verify that preparing a replacement charges the listed cost exactly once.
17. Track each successful application of The Kingmaker's Draught by caster, target and casting. A later source of Poisoned must not transfer the refund or extend its window. Test death from the spell or another cause, a resisted effect, early removal, expiry, an unrelated poison, duplicate death notifications and the Focus cap.
18. After agreement, update the handbook, reference pages, Foundry prompts and shared card definitions together. Include approach cards among the options for Forgetting in the handbook.
