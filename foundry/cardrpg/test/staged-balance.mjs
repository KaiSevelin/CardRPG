/** Seeded comparison of resource use over three encounters. No changes to a Foundry world. */
import { CARDRPG } from "../module/config.mjs";
import { WARRIOR_SKILLS } from "../module/content/cards.mjs";
import { opposition, samples } from "../module/content/challenges.mjs";
import { beginRun, drawOpposition, resistance, resultFor, settle } from "../module/challenges/rules.mjs";

const days = 5000;
// Pin this comparison to the published three-encounter day. The prepared
// library also contains rituals and copying, which have separate costs.
const library = samples(name => name);
const encounters = [
  "Escape the Flooded Prison", "Convince Captain Aldric", "The Third Landing • Rescue"
].map(name => {
  const match = library.filter(d => d.name === name);
  if (match.length !== 1 || match[0].system.recipe) throw new Error("Check balance encounter " + name);
  return match[0];
});
const skills = WARRIOR_SKILLS.flatMap(c => Array(c.copies).fill(c));
const fate = CARDRPG.fateDeck.flatMap(c => Array(c.count).fill(c));
const decks = new Map(opposition.map(d => [d.name,d.list.map(c => c.system)]));
const draw = (cards, random) => cards.splice(Math.floor(random() * cards.length),1)[0];

function compare(tokens, assist) {
  const stats = { lost:0, partials:0, refreshes:0, rests:0, assists:0, tests:0, remaining:0 };
  for (let day=1;day<=days;day++) {
    let seed = day;
    const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32);
    const party = [0,1].map(() => ({ tokens, deck:[...skills], hand:[], fate:[] }));
    function refill(p) {
      while (p.hand.length < 4 && p.deck.length) p.hand.push(draw(p.deck,random));
      p.hand.sort((a,b) => b.value - a.value);
    }
    function play(p) {
      const card = p.hand.shift();
      refill(p);
      if (card.wild && p.deck.length) {
        p.hand.push(draw(p.deck,random));
        p.hand.sort((a,b) => b.value - a.value);
        p.deck.push(p.hand.pop());
      }
      return card;
    }
    let turn = 0;
    for (const {system} of encounters) {
      const bags = new Map();
      for (const p of party) {
        if (p.deck.length < 9 && p.tokens) {
          p.tokens--;
          stats.rests++;
          p.deck = [...skills];
        }
        refill(p);
      }
      let run = beginRun(system,"sim",["a","b"]);
      while (!run.won && !run.lost && party.some(p => p.hand.length)) {
        const lead = party[turn];
        turn = 1-turn;
        const helper = party[turn];
        if (!lead.hand.length) continue;
        // A weak full hand can exchange two cards while keeping a token for the attempt.
        if (lead.tokens >= 2 && lead.deck.length >= 2 && lead.hand[0].value === 1) {
          lead.tokens--;
          stats.refreshes++;
          lead.hand.splice(-2);
          refill(lead);
          continue; // In the Assist scenario the teammate passes and leads next round.
        }
        const card = play(lead);
        const help = assist && helper.hand.length ? play(helper).value : 0;
        stats.assists += Number(!!help);
        stats.tests++;
        const stage = system.stages[run.stage];
        if (!bags.has(stage.deck)) bags.set(stage.deck, {cards:decks.get(stage.deck),remaining:[]});
        const face = drawOpposition(bags.get(stage.deck),random);
        const dc = resistance(face,card.approach || "agility",stage.modifier);
        if (!lead.fate.length) lead.fate = [...fate];
        const kept = draw(lead.fate,random);
        if (kept.special) lead.fate = [];
        const total = card.value + help + 2*(kept.value ?? 0);
        let outcome = resultFor({special:kept.special,total,dc,tokens:lead.tokens});
        if (outcome === "choice") {
          lead.tokens--;
          stats.partials++;
          outcome = "partial";
        }
        run = settle(run,{},outcome);
      }
      stats.lost += Number(!run.won);
      for (const p of party) p.deck.push(...p.hand.splice(0));
    }
    stats.remaining += party.reduce((n,p) => n+p.deck.length,0);
  }
  const avg = n => +(n/days).toFixed(2);
  return { tokens, assist, "lost %": +(100*stats.lost/(days*encounters.length)).toFixed(1),
    partials:avg(stats.partials), refreshes:avg(stats.refreshes), rests:avg(stats.rests),
    assists:avg(stats.assists), tests:avg(stats.tests), remaining:avg(stats.remaining) };
}

console.log("Two characters, three encounters, " + days + " days per case. Counts are party means per day.");
console.table([1,3].flatMap(n => [compare(n,false),compare(n,true)]));
