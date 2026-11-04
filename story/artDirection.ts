/**
 * The art direction of the World: what the painters draw for each place and land, and what its
 * living painting and sound bed do (design: `docs/design/story-bible.md`). It is written next to the
 * story (`lands.ts`) and keyed by the same ids, but it is never imported by the app: these are notes
 * for the people drawing and scoring the lands, so they stay out of the code a child's tablet loads
 * (2026-11-04: about 4 KB gzip of the entry chunk). `story.test.ts` keeps it complete: one entry per
 * land and per place, no strays.
 */

/** A land's painting and sound, as words for the artists. */
export interface LandArt {
  /** Mood colours of the painting (meaning is never carried by colour: Okabe-Ito plus icon and word). */
  palette: string;
  /** What the living painting moves (the shader's effects for this land). */
  ambient: string;
  /** The land's ambient sound bed and motif (audio is behind AUDIO_FEATURE_ENABLED). */
  sound: string;
}

/** A place's painting, as words for the artists. */
export interface PlaceArt {
  /** The spot painted for the guide to stand on. */
  stage: string;
  /** What in the place is the math: the props the favours are made of. */
  props: string;
}

/** Every land's painting and sound bed, by land id, in saga order. */
export const LAND_ART: Readonly<Record<string, LandArt>> = {
  jungle: {
    palette: "Leaf green, banana yellow, pond blue, warm sand.", // mood colours of the painting
    ambient: "Water ripples and glints, leaves sway, sun rays and pollen drift.", // what the living painting moves
    sound: "Birdsong, a soft marimba, frogs at the pond.", // the land's sound bed
  },
  reef: {
    palette: "Sky blue and mint water, lemon sun shafts, coral pink.", // mood colours of the painting
    ambient: "Caustic light on the sand, rising bubbles, swaying kelp, drifting plankton.", // what the living painting moves
    sound: "Soft bubbles, muffled waves, a glass harp.", // the land's sound bed
  },
  sky: {
    palette: "Sky blue, lemon, soft purple, cloud white.", // mood colours of the painting
    ambient: "Clouds drift past, flags and kites flutter, petals float on the wind.", // what the living painting moves
    sound: "Wind chimes, gentle strings, a far-away bird call.", // the land's sound bed
  },
  desert: {
    palette: "Warm orange, lemon sand, soft purple dusk, oasis teal.", // mood colours of the painting
    ambient: "Heat shimmer on the horizon, sand drifting along the dunes, a slow sun glint.", // what the living painting moves
    sound: "A soft wind, a gentle flute, the hush of sand.", // the land's sound bed
  },
  mountains: {
    palette: "Sky blue and mint snow, lemon sun, golden glow on the peaks.", // mood colours of the painting
    ambient: "Snow falls softly, mist drifts, pine branches sway, a soft glitter on the snow.", // what the living painting moves
    sound: "Wind, far-off bells, a soft choir.", // the land's sound bed
  },
  savanna: {
    palette: "Golden grass, warm orange, sky blue, acacia green.", // mood colours of the painting
    ambient: "Grass waves in the wind, heat shimmer far away, slow cloud shadows, dust in the sun.", // what the living painting moves
    sound: "Cicadas, a soft drum, a far-away rumble of hooves.", // the land's sound bed
  },
  polar: {
    palette: "Soft purple, mint ice, sky blue, aurora teal and magenta.", // mood colours of the painting
    ambient: "Slow aurora ribbons, falling snow, soft ice glints, breath puffs.", // what the living painting moves
    sound: "Creaking ice, soft synth pads, a far-away whale song.", // the land's sound bed
  },
  space: {
    palette: "Deep blue, soft purple, lemon stars, magenta nebula.", // mood colours of the painting
    ambient: "Stars fade in and out slowly, nebula clouds drift, soft meteor streaks.", // what the living painting moves
    sound: "Calm pads and a music box.", // the land's sound bed
  },
  waterfall: {
    palette: "Waterfall white, river teal, moss green, rainbow mist.", // mood colours of the painting
    ambient: "Water pours and sprays, a rainbow shimmers in the mist, ferns drip.", // what the living painting moves
    sound: "Rushing water, echoing calls, a soft wooden flute.", // the land's sound bed
  },
  orchard: {
    palette: "Apple red, leaf green, blossom pink, warm wood.", // mood colours of the painting
    ambient: "Blossoms fall, fruit sways on the branches, bees drift past.", // what the living painting moves
    sound: "Buzzing bees, wooden cart wheels, a bright ukulele.", // the land's sound bed
  },
  town: {
    palette: "Brick red, sky blue, lamplight yellow, ink purple.", // mood colours of the painting
    ambient: "Lamps glow, flags flutter, pages turn in the breeze.", // what the living painting moves
    sound: "A tram bell, a soft piano, the hush of a library.", // the land's sound bed
  },
  grove: {
    palette: "Blossom pink, leaf green, sunny yellow, sky blue.", // mood colours of the painting
    ambient: "Petals drift, leaves sway, butterflies flutter, dew sparkles.", // what the living painting moves
    sound: "Bird calls, buzzing bees, a soft harp.", // the land's sound bed
  },
  canyon: {
    palette: "Red rock, sandy orange, sky blue, copper.", // mood colours of the painting
    ambient: "Dust drifts in sunbeams, gears turn, a lantern glows in a cave.", // what the living painting moves
    sound: "Clinks and clanks, a canyon echo, a bouncy banjo.", // the land's sound bed
  },
  wetlands: {
    palette: "Reed green, rain grey, pond blue, sunset gold.", // mood colours of the painting
    ambient: "Rain ripples on the ponds, reeds sway, clouds drift, a rainbow fades in.", // what the living painting moves
    sound: "Raindrops, frogs at dusk, a soft rain stick.", // the land's sound bed
  },
};

/** Every place's painted stage and props, by place id, in saga order (the Jungle's ids are its regions). */
export const PLACE_ART: Readonly<Record<string, PlaceArt>> = {
  // jungle
  number_meadow: {
    stage: "A round wooden platform in a ring of banana trees.",
    props: "Bananas in baskets, bunches to compare.",
  },
  fact_forest: {
    stage: "A giant lily pad in the middle of the pond.",
    props: "Lily pads in rows of five, coconuts that make ten.",
  },
  place_valley: {
    stage: "A grassy ledge halfway up the sandstone cliffs.",
    props: "Bamboo bundles of ten, single nuts for ones.",
  },
  balance_bay: {
    stage: "A mossy rock beside the log seesaw over the river.",
    props: "The log seesaw and river stones to balance it.",
  },
  jaguar_rocks: {
    stage: "A flat, sunny rock on the jaguar's rocky hill.", // where Sage stands
    props: "Spot cards and dice dots, shown for a moment, to see at a glance.", // what the favours are made of
  },
  toucan_treetops: {
    stage: "A painted perch high in the treetops.", // where Palette stands
    props: "Feather patterns to copy, extend and grow; fruit to match and sort into baskets.", // what the favours are made of
  },
  hammock_hollow: {
    stage: "A hammock between two trees in a quiet hollow.", // where Zen hangs
    props: "Coconuts that drop into the hammock and roll out; frogs that hop on and off a log.", // what the favours are made of
  },
  // reef
  shell_beach: {
    stage: "A sand shelf beside a big open clam shell.",
    props: "Shells in tide pools shaped like ten-frames; waves take some away.",
  },
  kelp_forest: {
    stage: "A flat rock ring in the middle of the kelp.",
    props: "Otters floating in a raft; some swim off, how many stay.",
  },
  coral_garden: {
    stage: "A round brain-coral platform.",
    props: "Schools of fish joining and leaving; three groups to add.",
  },
  octopus_cave: {
    stage: "A ledge at the mouth of the cave, lit by glowing pearls.",
    props: "A long path of pearls to 120, strings of ten pearls.",
  },
  // sky
  cloud_meadow: {
    stage: "A fluffy cloud platform.",
    props: "Birds and cloud puffs sorted into picture graphs and bars.",
  },
  kite_ridge: {
    stage: "A floating rock with a kite post.",
    props: "Kite tails and wings measured with feather units and a ruler.",
  },
  balloon_port: {
    stage: "The deck of a balloon basket.",
    props: "Ropes in lengths to add; balloons tied in fives and tens.",
  },
  sundial_peak: {
    stage: "The flat top of a sunny peak beside a big clock.",
    props: "The cloud clock and the sundial's shadow.",
  },
  // desert
  oasis: {
    stage: "A palm-root island in the oasis pool.",
    props: "Flat and solid shapes in the sand and the palms.",
  },
  cactus_garden: {
    stage: "A flat stone beside a tall saguaro cactus.",
    props: "Shapes made of cactus arms: count the sides and corners.",
  },
  dune_ridge: {
    stage: "The smooth crest of a sand dune.",
    props: "Shape tiles that fit together; a tiled floor in rows and columns.",
  },
  sunset_tent: {
    stage: "A rug in front of a striped tent.",
    props: "Flatbread and fruit cut into equal shares.",
  },
  // mountains
  switchback_trail: {
    stage: "A wide ledge at a bend in the trail.",
    props: "Trail markers counting hundreds, tens and ones.",
  },
  pine_hollow: {
    stage: "A log beside a little cabin in the pines.",
    props: "Logs in bundles of ten to add; ten loose logs make a new bundle.",
  },
  snow_lodge: {
    stage: "A snow bank by the lodge door.",
    props: "Snowballs in tens and hundreds; some roll away.",
  },
  summit_market: {
    stage: "The plateau at the summit, beside a little market stall.",
    props: "Coins and notes to pay for warm cocoa and mittens.",
  },
  // savanna
  acacia_shade: {
    stage: "A root mound under a flat-topped acacia tree.",
    props: "Weaver-bird nests hanging in rows and columns.",
  },
  waterhole: {
    stage: "A muddy rock at the water's edge.",
    props: "Zebras drinking in equal groups; groups of 2, 5 and 10.",
  },
  termite_towers: {
    stage: "The step at the foot of a tall termite mound.",
    props: "Seeds shared equally among friends; mound blocks in equal stacks.",
  },
  baobab_bridge: {
    stage: "A hollow in the trunk of a giant baobab tree.",
    props: "Bridge planks in arrays that split into easy facts.",
  },
  // polar
  igloo_village: {
    stage: "An ice-block step at the door of an igloo.",
    props: "Igloo floors tiled with ice squares; a fence around the edge.",
  },
  puffin_cliffs: {
    stage: "A grassy ledge on the sea cliffs.",
    props: "Fish bars cut into equal parts.",
  },
  aurora_pond: {
    stage: "A wide ice floe in the middle of the pond.",
    props: "Ice floes spaced along a number line from 0 to 1.",
  },
  whale_bay: {
    stage: "The edge of the sea ice above the bay.",
    props: "Ice bars cut in halves, quarters and eighths that line up.",
  },
  // space
  moon_garden: {
    stage: "The rim of a moon crater full of moon flowers.",
    props: "Craters along a number line; round to the nearest crater.",
  },
  planet_parade: {
    stage: "The ring of a big friendly planet.",
    props: "Planets turning on a time line: start, end, how long.",
  },
  comet_slide: {
    stage: "The bright tail of a slow comet.",
    props: "Comet tails measured and marked on a line plot.",
  },
  star_bridge: {
    stage: "The deck of a bridge made of stars.",
    props: "Star patterns that follow a rule; one favour from every land.",
  },
  // waterfall
  rhyme_rocks: {
    stage: "A flat rock beside the falling water.", // where Echo stands
    props: "Picture stones in pairs that rhyme, like cat and hat, bee and tree.", // R01 rhyme_pair
  },
  drum_ledge: {
    stage: "A ledge of drum-shaped stones beside the spray.", // where Rhythm stands
    props: "Log drums to tap, one beat for each part of a word.", // R02 syllable_clap
  },
  sound_pools: {
    stage: "A smooth stone between three still pools.", // where Zen rests
    props: "Three pools for the first, middle and last sound; picture pebbles to drop in.", // R04 sound_sort
  },
  box_bridge: {
    stage: "The end of a rope bridge across the river.", // where Atlas stands
    props: "Bridge planks as sound boxes, one counter pushed in for each sound.", // R05 sound_boxes
  },
  slide_rapids: {
    stage: "A wet rock at the top of a smooth water slide.", // where Beaker stands
    props: "A first-sound raft and an end-sound raft that slide together into one word.", // R03 onset_rime_slide
  },
  swap_spring: {
    stage: "A mossy stone in a bubbling spring.", // where Pixel sits
    props: "Sound bubbles: pop one sound out of a word and a new one in.", // R06 sound_swap
  },
  // orchard
  letter_garden: {
    stage: "A painted bench under the biggest letter tree.", // where Palette perches
    props: "Letter fruit, big and small, and a picture basket for each letter's sound.", // R07 letter_match
  },
  tile_workshop: {
    stage: "A workbench in an old apple barn.", // where Beaker works
    props: "Wooden letter tiles to slide into three word slots under a picture.", // R08 tile_build
  },
  word_ladder: {
    stage: "A strong ladder leaning on an apple tree.", // where Atlas stands
    props: "Ladder rungs where each step changes one letter: cat, cot, dot.", // R09 word_chain
  },
  vowel_switch: {
    stage: "A stone switch beside the orchard pond.", // where Pixel sits
    props: "Word signs with a switch: add an e, and cap turns into cape.", // R10 vowel_switch
  },
  digraph_docks: {
    stage: "A wooden dock on the orchard pond.", // where Rhythm sits
    props: "Letter magnets that stick in pairs: sh, ch, th and wh.", // R11 digraph_magnet
  },
  // town
  sight_word_stones: {
    stage: "A sunny step on the stone path into town.", // where Zen rests
    props: "Path stones, each with a word to know at a look: the, is, said.", // R12 sight_word
  },
  picture_match_market: {
    stage: "A striped stall in the market square.", // where Palette perches
    props: "Word labels to read and match to pictures of fruit and toys.", // R14 decode_match
  },
  syllable_mill: {
    stage: "The door of a turning windmill.", // where Atlas stands
    props: "Big word sacks that split into parts: pump and kin, rab and bit.", // R13 syllable_split
  },
  act_it_out_stage: {
    stage: "The front of the little town theatre.", // where Sage stands
    props: "Sentence cards to read and then act out: The cat naps.", // R15 act_it_out
  },
  echo_library: {
    stage: "A cosy reading nook in the library.", // where Echo perches
    props: "Short stories to hear, then read again, smooth and clear.", // R16 echo_read
  },
  // grove
  needs_garden: {
    stage: "A big flower that opens like a stage.", // where Journey lands
    props: "Water, sunlight, food and shelter cards to give to plants and animals.", // S12 needs_provider
  },
  habitat_hills: {
    stage: "A sunny rock on top of a grassy hill.", // where Pixel sits
    props: "Animal cards to move to a pond, a forest or a desert home, then count the kinds.", // S13 habitat_sort
  },
  seed_trail: {
    stage: "A potting bench at the start of the trail.", // where Beaker works
    props: "Seed pots with and without water or light; bees and birds that carry seeds and pollen.", // S14 fair_plant_test, S15 seed_pollen_carrier
  },
  family_nest: {
    stage: "A wide branch beside a big nest.", // where Atlas sits
    props: "Baby and grown-up animal cards to match by how they look and act.", // S16 parent_young_match
  },
  // canyon
  push_park: {
    stage: "A flat rock at the bottom of a ramp.", // where Atlas stands
    props: "Carts, balls and a ramp to push, pull and roll toward a flag.", // S1 push_pull, S2 ramp_target
  },
  warm_ledge: {
    stage: "A shady branch over a sunny ledge.", // where Zen hangs
    props: "Rocks in sun and shade, umbrellas, and ice and butter that change when warmed.", // S3 sun_shade, S11 heat_change
  },
  glow_cave: {
    stage: "A rock at the mouth of a dark cave.", // where Pixel sits
    props: "A lantern, and glass, paper and wood to put in the light's path.", // S5 light_dark_see, S6 light_materials
  },
  drum_hollow: {
    stage: "A hollow log drum in the canyon wall.", // where Rhythm sits
    props: "Drums and strings that shake to make sound; a lantern to send signals.", // S4 sound_vibration, S7 signal_pattern
  },
  materials_market: {
    stage: "A crate stall in the canyon market.", // where Beaker works
    props: "Wood, metal, cloth and plastic to sort, test and build with.", // S8 material_sort, S9 material_test_pick, S10 rebuild_pieces
  },
  // wetlands
  weather_tower: {
    stage: "The top step of a wooden weather tower.", // where Rhythm sits
    props: "Weather pictures to tally: sunny, cloudy, rainy, windy and snowy days.", // S17 weather_tally
  },
  sun_moon_hill: {
    stage: "A branch on the tree at the top of the hill.", // where Zen hangs
    props: "The sun, the moon and the stars to place in day and night skies; daylight in each season.", // S18 sky_cycle
  },
  water_map_bay: {
    stage: "A post at the end of a boardwalk over the bay.", // where Echo perches
    props: "Map pieces of land, ponds, rivers and sea to place.", // S19 land_water_map
  },
  washaway_banks: {
    stage: "A muddy bank beside the river.", // where Atlas stands
    props: "Sand, rocks, plants and walls to stop wind and water carrying the land away.", // S20 erosion_defense
  },
};
