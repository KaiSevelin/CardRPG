/**
 * **The documents' own pictures: plates, declared by name.**  [BUILT 2026-12-30]
 *
 * Every other picture in `art/` belongs to a piece of the game -- a card, an item, a creature --
 * and is found from that piece's name. A plate belongs to a PAGE: the handbook's running scene at
 * the broken bridge, a building in the world guide, a ruler beside the paragraph that names them.
 * Nothing in the game asks for one, so they are declared here, beside the builder that places
 * them, and not in `module/art.mjs`, which the game loads.
 *
 * **A plate is placed by a marker in the markdown** -- `<!-- plate: The Rope Across -->` -- the
 * same way the map is, so the source stays plain text. The marker is resolved against this list,
 * which means a plate that is not declared cannot reach a page, and a plate declared and never
 * placed is a failure the suite reports rather than a picture drawn for nothing.
 *
 * **A plate with no file yet is simply absent from the page.** The list is the commission: the
 * prompt book prints a subject for every entry, and the page fills in as the pictures arrive. A
 * handbook chapter that had a borrowed card picture keeps it (`stand`) until its own is drawn.
 *
 * Two shapes, because a place is wide and a person is tall:
 *   - **wide** -- 1536 x 1024, a full-width plate across the column;
 *   - **tall** -- 1024 x 1536, floated beside the paragraph, the way the card plates are.
 */
import { slug, DELIVERY } from "../module/art.mjs";

export const PLATE_GROUPS = [
  { key: "scenes/handbook", title: "Handbook scenes", shape: "wide",
    why: "One scene, followed all the way through the player's handbook: a caravan comes out of "
      + "the tunnels at a river whose bridge has fallen, and a girl is stranded on the far bank as "
      + "the alarm bell rings. Each chapter opens on the next moment of it. The cover goes on the "
      + "front page as well." },
  { key: "scenes/world", title: "World plates — places and buildings", shape: "wide",
    why: "The world guide's places, drawn as somebody arriving would see them. Where a district "
      + "or an enclave already has its origin picture, the plate is of a particular building or "
      + "road in it rather than the place again." },
  { key: "scenes/people", title: "World plates — people and rulers", shape: "tall",
    why: "The rulers the world guide names, one portrait each, beside the paragraph that "
      + "introduces them, and a few of the ordinary people a character will meet on the roads." }
];

const SIZE = { wide: "1536x1024", tall: "1024x1536" };

/*
 * The subjects. Each says what the picture is OF -- the capsule carries the style, the format and
 * the palette, as it does for every other group. Written from the documents rather than invented:
 * a detail here that the page does not say is a detail a reader will look for and not find.
 */
const HANDBOOK = [
  { name: "The Broken Bridge", front: true,
    subject: "A river gorge at the moment a caravan comes out of a tunnel mouth in the near "
      + "cliff: four small travellers and a laden mule against the light. Across the gorge a stone "
      + "bridge has lost its middle span. On the far bank stand an old ferry winch and a bell "
      + "tower, and one small girl beside the winch. A high, wide view, the people small in it." },
  { name: "Out of the Dark", stand: ["items/climbing-rope", "Climbing Rope"],
    subject: "Looking out from inside a tunnel mouth into daylight: the dark shapes of travellers "
      + "shading their eyes, one still holding up a lit lantern, and beyond them, bright and far, "
      + "the river and the bridge with its middle gone." },
  { name: "The Last Night in the Workshop", stand: ["nodes/background/guild-apprentice", "Guild Apprentice"],
    subject: "A young apprentice with a broad nose, tired eyes and a smudge of soot packs "
      + "lockpicks into a satchel by lantern light. Gears, files and half-mended locks "
      + "crowd the bench. The door opens onto darkness." },
  { name: "The Rope Across",
    subject: "From beside the thrower on the near bank: a figure braced on wet rocks swings a "
      + "weighted line out over the gap where the bridge has fallen, and on the far bank the girl "
      + "stretches up to catch it beside the ferry winch. Spray, and the two broken ends of the "
      + "bridge framing the throw." },
  { name: "The Bell Tower Falls",
    subject: "On the far bank the old bell tower comes down: beams and stones in mid-fall, the bell "
      + "swinging loose, dust rising, and in the foreground one traveller diving clear with an "
      + "arm over their head." },
  { name: "The Guard at the Landing",
    subject: "Two people on the wet stone steps of a ferry landing. A hired guard charges down "
      + "with a spear and a traveller raises a sword to parry him at the water's edge." },
  { name: "Turned Aside",
    subject: "Close on the instant a spear thrust meets a raised wooden shield: splinters "
      + "flying, the defender's boots skidding on wet stone, and a second attacker just arriving "
      + "at the edge of the frame." },
  { name: "Mending by Lantern",
    subject: "A shallow cave under a cliff at night, a small fire: one traveller stitching a gash "
      + "on a companion's forearm by lantern light, a healer's kit open on a blanket, and a dented "
      + "breastplate and a notched sword laid out beside them to be mended." },
  { name: "The Ritual at the Ferry House",
    subject: "The ruined ferry house by night: a chalk circle on its floor, candles round it, a "
      + "carved wooden mask on a stool, three figures kneeling at the edge, and something taking "
      + "shape in the smoke above the circle that is not quite a face." },
  { name: "Four Ways",
    subject: "Four travellers on the riverbank at dawn, each told apart by how they stand: a big "
      + "one leaning on a long sword, a slight one in a hood half in shadow, a scholar with a book "
      + "under one arm and ink on the fingers, and one with a holy symbol on a cord, eyes closed." },
  { name: "Holding the Landing",
    subject: "A high view of the ferry landing. An archer kneels on a rock above a shield-bearer "
      + "and the girl crouched behind him. Across the river three insectoid attackers close "
      + "in, one creeping, one rearing and one leaping." },
  { name: "The Ferryman",
    subject: "A flat ferry raft on the wide river, a weathered ferryman poling it, the travellers "
      + "aboard with their packs, and the girl at the front pointing at a gap between two hills on "
      + "the horizon." },
  { name: "The Road Through the Gap",
    subject: "The company seen from behind, walking up a track into a narrow gap between two "
      + "hills at evening, the girl leading, the river far below them and a long road ahead." }
];

const WORLD = [
  { name: "The Airships Come",
    subject: "Year zero: enormous living airships, ribbed and segmented like the bodies of "
      + "insects, coming down through cloud over a walled city at dusk, and from their undersides "
      + "ropes of small insect-like figures pouring down onto the roofs. The people on the walls "
      + "are tiny." },
  { name: "The Ring Is Lit",
    subject: "Red-robed blood mages raise their arms by standing stones on a rocky hillside. A "
      + "vast dome of light rises over the fields and city. The ground outside the ring is "
      + "empty." },
  { name: "Geistburg on Its Mesa",
    subject: "A huge flat-topped mesa rising out of a farmed plain, a decayed palace city crowded "
      + "along its rim, slums spilling down its flanks, cable cars hanging on long cables from the "
      + "top to the plain, and a stair cut into the rock face." },
  { name: "The Academy and the Cathedral",
    subject: "A broad, tall academy tower rises above a village on the left. Across the fields a "
      + "single cathedral dominates the skyline on the right. A farmer gathers grain in the "
      + "foreground." },
  { name: "Black Harbour",
    subject: "A harbour town of near-black, tarred timber houses with narrow alleys climbing the "
      + "slope of a deep fiord. Fishing boats lie at the quays below a great lighthouse on "
      + "the headland." },
  { name: "The Ruby's Palaces",
    subject: "Neglected white marble winter palaces with crumbling parapets, peeling ornament "
      + "and broken arches overlook vineyard terraces and a shallow bay at low tide. An "
      + "opera house dome rises beyond the sandbars." },
  { name: "The Ziggurat of Sammel",
    subject: "A desert city of separately walled quarters with canals of oasis water drawn "
      + "through them, and in the central quarter a great stepped pyramid, the tallest thing in "
      + "the region, with dry mountains behind." },
  { name: "The Necropolis at Lempak",
    subject: "A small desert oasis surrounded by a city of the dead. Rows of plain rectangular "
      + "stone tombs with blank flat lids stand under palms. Pyramids and crypt doors rise "
      + "beyond the pool." },
  { name: "The Tithe at Karmat",
    subject: "An officer draws lots from an iron pot in a forest academy yard. Grimy young "
      + "recruits in stained padded jackets shrink back, visibly anxious and unwilling. A "
      + "smelter smokes behind them." },
  { name: "Farsee on Its Hill",
    subject: "Farsee stands on a steep coastal hill in driving rain. Storm waves break against "
      + "the cliffs below its pale walls and tiny harbour. Wind bends the conifers and blows "
      + "the smoke of warlords' campfires through the forest." },
  { name: "Weder in the Grey Bog",
    subject: "A grey bog where a forest stood, burnt bare trunks still upright in it, and in the "
      + "distance the broken towers and sunken levels of a vast ruined labyrinth city, a rusted "
      + "rail line running out into the mire." },
  { name: "The Red Tower",
    subject: "A menacing dark red keep looms above a cliff fortress under heavy storm clouds. A "
      + "single stair climbs the granite face from a tiny harbour in the stormy sea." },
  { name: "Kelp Bay",
    subject: "A thin strip of beach under towering cliffs, its houses stacked five storeys high "
      + "on one another, the cliff face honeycombed with lit caves of warehouses and bars, ships "
      + "crammed into the harbour, fog in the alleys." },
  { name: "Sonebra",
    subject: "A white limestone island plateau in a rough sea, crowned by a walled city of "
      + "slender towers and spires, more elvish than human, warm and sunlit." },
  { name: "Regensburg over Spear Pass",
    subject: "A huge fortress city wedged onto a cliff above a mountain pass, three concentric "
      + "high walls dividing it into rings, and cavalry riding out through a gate in the outermost." },
  { name: "Wolf Peak",
    subject: "On a smoking volcano, fire beacons mark the long stairs of a monastery. A tattooed "
      + "monk watches as one monk kneels, another climbs with a staff and a third tends a "
      + "flame." },
  { name: "Echterhof under Smoke",
    subject: "A single low bank of dark smoke hangs over tiered marble palaces, its source "
      + "unseen. The rooftops are free of chimneys. Field hands work in bright sunshine "
      + "outside the walls." },
  { name: "Velderon",
    subject: "A chalk-white palace with one restored corner, standing among the vast overgrown "
      + "ruins of an ancient elven city, and in its heart a tall arch holding the shimmer of "
      + "another, lovelier landscape." },
  { name: "The Skull Road",
    subject: "A dusty track across a hellish desert under a burning sky, its edges marked by tall "
      + "poles topped with skulls, a small caravan keeping carefully between them, and a wall of "
      + "sandstorm on the horizon." },
  { name: "Highfall",
    subject: "A walled mountain town built into a cliff, a waterfall pouring over its walls, a "
      + "castle at its top and high bogs in the valley below." },
  { name: "Desert Stream",
    subject: "A small oasis with open water and palms among dunes. Mud houses cluster around the "
      + "pool under open sky. The red-robed blood mages live apart in a walled compound." },
  { name: "The Pillars",
    subject: "An underground road town inside a vast tunnel held up by carved stone pillars, "
      + "inns and bonded warehouses built between them, lanterns everywhere, carts of fish and a "
      + "loud crowd." },
  { name: "Sol",
    subject: "A medieval luxury steam train of carved oak and gilded iron, with pointed arches, "
      + "spoked wheels and a lantern set into its prow, draws in beneath a cavern city's "
      + "terraced hot baths and domed temple." },
  { name: "The Night Express",
    subject: "An armoured steam train built like a medieval siege tower thunders down rails in a "
      + "black tunnel. Iron straps bind its oak hull, a great lamp lights the track and "
      + "pale eyes watch from a side passage." },
  { name: "The Lost Inn",
    subject: "A rough inn blasted out of the rock midway along a narrow walking tunnel, porters "
      + "with huge back-loads crammed at the tables beside strange travellers, a fire and a low "
      + "ceiling." },
  { name: "The Deep",
    subject: "A great underground lake in a cavern, a rowing boat with lanterns crossing it, and "
      + "the walled harbour village on the far shore lit like a few sparks." },
  { name: "The Vault Door at Erleng",
    subject: "The end of a twin-railed tunnel, bricked up behind a massive round vault door "
      + "carved with protective patterns, two guards with lanterns before it and frost on the "
      + "bricks." },
  { name: "The Summer Village",
    subject: "An unnervingly quiet village of white-trimmed houses and giant mushrooms in an "
      + "earthen cavern. A shaft of light falls across two travellers. Long dark shadows "
      + "reach across the path from the silent houses." },
  { name: "Chguuth",
    subject: "A colossal deserted-looking anthill of earth and chitin rises from the dry salt "
      + "bed of Lost Lake. Bare eroded spires stand against an empty sky in the heat haze." },
  { name: "The Mummers of the Five",
    subject: "A procession through a fishing village street: people in animal masks -- a fish, a "
      + "shark, a conch shell -- singing and pressing drink on the onlookers, with drums behind." },
  { name: "The Three Books",
    subject: "Three books on a dark table, one bound in grey, one stained wine-dark, one yellowed, "
      + "with a thin knife, a stoppered vial and a carnival half-mask beside them and one candle." }
];

const PEOPLE = [
  { name: "Artebus XII",
    subject: "The emperor of the Core: a sharp-eyed man in his forties in a heavy embroidered coat "
      + "and a thin crown, one hand flat on a map, and behind him two imperial guards in "
      + "flamboyant plumed hats and lacquered masks." },
  { name: "The Patriarch",
    subject: "The nameless head of the Church of the Eternal God: an old man whose face is hidden "
      + "by a plain veil under a tall mitre, in white and gold vestments, holding a heavy book." },
  { name: "The Worm",
    subject: "The leader of the Weasels, never seen clearly: a figure in beggar's rags sitting in "
      + "a cellar's shadow so that only a pale hand and a chin show, a ring of listeners at the "
      + "edge of the lamplight." },
  { name: "The Ruby Council",
    subject: "Three councillors side by side: an elegant woman with piled pink-dyed hair and a "
      + "fan, a lean grey financier with ledgers under his arm, and a heavy man with a magnificent "
      + "moustache holding a glass of wine." },
  { name: "Sarnak III",
    subject: "The emir of Sammel: a heavy-lidded tyrant on a cushioned throne in silk, wearing too "
      + "much jewellery, and in the shadow of the pillar behind him a grey-hooded figure watching." },
  { name: "Stanislav Smythe",
    subject: "The lord of Karmat: a gaunt man in a worn, fur-collared officer's coat at a window "
      + "over a training yard, a ledger of names in his hand." },
  { name: "Archibald Hohenheim",
    subject: "A ten-year-old baron on a chair too big for him in a stone hall, solemn and small in "
      + "a velvet coat, two adults in rich dark clothes leaning in from either side to whisper." },
  { name: "The Red Lady",
    subject: "The elderly ruler of Hyrlock's blood mages, stern and silver-haired, sits on a "
      + "granite throne in deep red robes. A thin scar crosses each open palm. A storm "
      + "rages at sea through the window." },
  { name: "Samuel Longhorn",
    subject: "The harbour captain of Kelp Bay: a weathered old sea veteran with a grey beard and "
      + "a captain's coat, laughing, a mug in his hand, fog and cliff behind him." },
  { name: "The White Witch",
    subject: "The legendary ruler of Solemn: a tall woman in white whose age cannot be told, pale "
      + "hair loose, at a balustrade among white spires, her shadow falling the wrong way." },
  { name: "Erich Hoffstadt",
    subject: "Erich Hoffstadt, the grey-haired Marshal of Regensburg, stands straight in plain "
      + "armour and a heavy cloak. His son Hans, young and eager with a broad crooked nose "
      + "and uneven skin, wears matching armour at his shoulder." },
  { name: "Zarabar",
    subject: "The high priest of Wolf Peak: an old man tattooed over every inch of skin, head "
      + "shaven, lit by firelight from below, a hard and wise face, a beacon burning behind him." },
  { name: "Bartholomew Fern",
    subject: "The thin human mayor of Echterhof in a clerk's coat clutches a list. A low brow, "
      + "direct stare and barely perceptible smile suggest a threat. Smoke hangs over a "
      + "marble palace behind him." },
  { name: "A Strigoi Prince",
    subject: "A vampire prince of Echterhof with pale, deeply lined skin, dark hair and firmly "
      + "closed lips turns in his high-collared coat. A crypt door opens behind him in the "
      + "marble hall." },
  { name: "Finn Chaem",
    subject: "The elven ambassador at Velderon holds a sealed scroll. He raises his chin and "
      + "looks down his nose with haughty disdain. Pale robes catch the light from the "
      + "ruined arches." },
  { name: "Fahlas",
    subject: "The god-king of Saag et Haar: an impossibly old necromancer king, skin like "
      + "parchment over a strong skull, on a throne of bone and gold under a crown of dark metal, "
      + "his attendants not alive." },
  { name: "Cardinaless Verbona",
    subject: "The duchess of Farsight, who is also a cardinal: a stern woman in cardinal's robes "
      + "over ducal finery, holding a sceptre that is also a holy symbol, a mountain town behind." },
  { name: "Guilo Vermetti",
    subject: "The head of the Dream Guild, an old diagonal scar on one cheek, rests his chin on "
      + "his hand and smiles faintly. Seed pods hang above him and a bodyguard waits in the "
      + "doorway." },
  { name: "Samora",
    subject: "The elderly matriarch of Desert Stream's blood mages stands alone in a red veil "
      + "and a necklace of gold discs. Palms shade the desert behind her." },
  { name: "Frank Wester",
    subject: "The ruler of Sol, who has lost both legs, sits in an extravagantly gilded wheeled "
      + "chair, smiling beneath great heaps of gold chains, bracelets, rings and "
      + "medallions. Steam rises from the baths behind him." },
  { name: "Bo Yort",
    subject: "The mayor of the Summer Village, his dark hair wildly tousled and his expression "
      + "serious, spreads his arms in a formal old-fashioned suit. White-trimmed houses "
      + "stand in the cavern behind him." },
  { name: "A Furnace Engineer",
    subject: "An older refugee engineer of the Furnace adjusts a brass mechanism. Soot streaks "
      + "her lined face, hands and rolled sleeves. Goggles sit on her greying curls and a "
      + "charm hangs above her tool apron." },
  { name: "A Fiord Clansman",
    subject: "An ageing Fiord clansman hunches against the freezing wind on a timber quay. He "
      + "grips his heavy cloak at the family brooch. Frost rims the fur collar and his "
      + "breath clouds the air." },
  { name: "A Tithe Soldier",
    subject: "A newly sold young woman of the Tithe from Karmat looks nervously over her "
      + "shoulder. She has a blunt nose, wind-chapped cheeks and untidy hair. She clutches "
      + "her lot-token as the line files through the gate." },
  { name: "A Coast Road Porter",
    subject: "A porter on the Coast Road, bent under a huge back-frame load lashed with rope, a "
      + "lantern hung from a pole, sweating in a narrow tunnel." },
  { name: "A Weasel",
    subject: "A street informant of the Core: a ragged beggar with sharp eyes in a doorway, a small "
      + "weasel pin hidden under the collar, passing a folded note to a child." },
  { name: "A Blood Mage on the Road",
    subject: "A blood mage of Hyrlock sent to renew an enclave's ward: a young woman in travelling "
      + "red robes, a ritual knife at her belt, bandaged hands, escorted by two guards." },
];

/*
 * **What the caption under a plate says after its name.**  [2026-12-30]
 *
 * A handbook scene sits beside the story it shows and needs nothing but its name. A place or a
 * person in the world guide does: "Zarabar" under a portrait says nothing to somebody who has not
 * read the paragraph yet. Taken from the world guide's own words, so a caption cannot name a role
 * the page does not give.
 */
const CAPTIONS = {
  "The Airships Come": "year 0 of the new count",
  "The Ring Is Lit": "year 87, the pact with the blood mages of Hyrlock",
  "Geistburg on Its Mesa": "Athor's old capital, in the Core",
  "The Academy and the Cathedral": "across the fields of the Core",
  "Black Harbour": "capital of the Fiord",
  "The Ruby's Palaces": "winter palaces above the vineyards",
  "The Ziggurat of Sammel": "the seat of the emir, in the Iron",
  "The Necropolis at Lempak": "the holy town at the western oasis",
  "The Tithe at Karmat": "the lot that sells a tenth of each intake",
  "Farsee on Its Hill": "the Hohenheims' town, in the north of the Amber",
  "Weder in the Grey Bog": "what the Furnace became after 879",
  "The Red Tower": "Mander Cliff, on Hyrlock",
  "Kelp Bay": "the last port on the west coast",
  "Sonebra": "the witches' city on Solemn",
  "Regensburg over Spear Pass": "the fortress enclave in the Spear Mountains",
  "Wolf Peak": "the monastery of the Fire, never once taken",
  "Echterhof under Smoke": "the Strigoi city and its sunlit farmland",
  "Velderon": "the elves' embassy, and its gate to the Second Side",
  "The Skull Road": "through the Third Side, between Saag et Haar and Sammel",
  "Highfall": "one of the three towns of the Triple Enclave",
  "Desert Stream": "the third oasis, held by its blood mages",
  "The Pillars": "a road town on the West Road",
  "Sol": "the pleasure city on the South Road",
  "The Night Express": "the train on the East Road",
  "The Lost Inn": "midway along the Coast Road",
  "The Deep": "the underground lake on the Cracked Road",
  "The Vault Door at Erleng": "the sealed end of the North-East Road",
  "The Summer Village": "the human quarter inside Xtchaargh",
  "Chguuth": "the main hive, in the bed of Lost Lake",
  "The Mummers of the Five": "the old faith of the coasts",
  "The Three Books": "of the Grey, the Purple and the Yellow",
  "Artebus XII": "emperor of the Core, of the House of Cinder",
  "The Patriarch": "head of the Church of the Eternal God",
  "The Worm": "leader of the Weasels",
  "The Ruby Council": "Madame Balaga, Samuel Bockinghaus and Vergilius Brontanelli",
  "Sarnak III": "emir of Sammel",
  "Stanislav Smythe": "lord of Karmat",
  "Archibald Hohenheim": "baron of Farsee",
  "The Red Lady": "ruler of Mander Cliff and the blood mages",
  "Samuel Longhorn": "harbour captain of Kelp Bay",
  "The White Witch": "ruler of Solemn",
  "Erich Hoffstadt": "Marshal of the Realm, with his son Hans",
  "Zarabar": "high priest of Wolf Peak",
  "Bartholomew Fern": "mayor of Echterhof",
  "A Strigoi Prince": "one of the five princes of Echterhof",
  "Finn Chaem": "the elves' ambassador at Velderon",
  "Fahlas": "god-king of Saag et Haar",
  "Cardinaless Verbona": "duchess of Farsight",
  "Guilo Vermetti": "head of the Dream Guild",
  "Samora": "matriarch of Desert Stream",
  "Frank Wester": "ruler of Sol",
  "Bo Yort": "mayor of the Summer Village",
  "A Furnace Engineer": "one of the guilds that got out",
  "A Fiord Clansman": "of one of the twelve families",
  "A Tithe Soldier": "sold out of Karmat",
  "A Coast Road Porter": "hauling the blood tax",
  "A Weasel": "the slow resistance of the Core's poor",
  "A Blood Mage on the Road": "sent from Hyrlock to renew a ward",
};

const OF_GROUP = { "scenes/handbook": HANDBOOK, "scenes/world": WORLD, "scenes/people": PEOPLE };

/** Every plate, with its group, its shape, its size and the file it is drawn to. */
export const PLATES = PLATE_GROUPS.flatMap(group => OF_GROUP[group.key].map(plate => ({
  ...plate,
  caption: CAPTIONS[plate.name] ?? null,
  group: group.key,
  shape: group.shape,
  size: SIZE[group.shape],
  file: `${group.key}/${slug(plate.name)}.${DELIVERY.format}`
})));

/** A plate by its name, or nothing: the builder throws on nothing, the way it does for a map. */
export const plateNamed = name => PLATES.find(p => p.name === name) ?? null;
