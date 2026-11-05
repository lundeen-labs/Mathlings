/**
 * What each place's story says that the app never reads: the place's need (the adventure's premise),
 * its guide's catchphrase and the page that says its guide's fact. They are written next to the story
 * (`lands.ts`) and keyed by the same place ids, but no app module imports them: they are notes for the
 * people writing and checking the story, so they stay out of the code a child's tablet loads (trim T1,
 * contract `docs/curriculum/delivery/wave-1b.md` E1: about 2.5 KB gzip of the entry chunk, following
 * `artDirection.ts`). `story.test.ts` keeps them complete (one entry per place, in story order, no strays),
 * runs the copy rules over the need and the catchphrase, and fails if an app module imports this file.
 */

/** One place's notes. */
export interface PlaceNotes {
  /** What the place needs: the adventure's premise, in the guide's world. */
  need: string;
  /** How the guide talks in this place: its catchphrase (writing rule 7), one per place. */
  catchphrase: string;
  /** The page that says the guide's fact (`Guide.fact` in `lands.ts`): a zoo, aquarium, museum or survey. */
  factSource: string;
}

/** Every place's notes, by place id, in story order. */
export const PLACE_NOTES: Readonly<Record<string, PlaceNotes>> = {
  // Mathlings Jungle (land "jungle")
  number_meadow: {
    need: "Beaker's baskets are empty. Can you fill them?", // what the place needs, the adventure's premise
    catchphrase: "Wow, let's count!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/monkey", // the page that says the guide's fact
  },
  fact_forest: {
    need: "Rhythm needs ten on every lily pad row. Let's make ten!", // what the place needs, the adventure's premise
    catchphrase: "Hop, hop, hooray!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // San Diego Zoo: eggs hatch into tadpoles with gills and a tail
  },
  place_valley: {
    need: "Atlas is building a tower. He needs tens and ones.", // what the place needs, the adventure's premise
    catchphrase: "Let's build it together.", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },
  balance_bay: {
    need: "The seesaw tips! Pixel needs both sides the same.", // what the place needs, the adventure's premise
    catchphrase: "A puzzle for us!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/chameleon", // the page that says the guide's fact
  },
  jaguar_rocks: {
    need: "Sage shows his spots for a moment. How many did you see?", // what the place needs, the adventure's premise
    catchphrase: "One quick look!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/jaguar", // the page that says the guide's fact
  },
  toucan_treetops: {
    need: "Palette paints patterns. Can you see what comes next?", // what the place needs, the adventure's premise
    catchphrase: "What comes next?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/toucan", // the page that says the guide's fact
  },
  hammock_hollow: {
    need: "Coconuts drop in and roll out. How many does Zen have now?", // what the place needs, the adventure's premise
    catchphrase: "Slowly, one at a time.", // how the guide talks here (writing rule 7)
    factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says the guide's fact
  },

  // Coral Reef (land "reef")
  shell_beach: {
    need: "The waves took Shelly's shells. How many are left?", // what the place needs, the adventure's premise
    catchphrase: "Let's look in the pools!", // how the guide talks here (writing rule 7)
    factSource: "https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/hermit-crab", // the page that says the guide's fact
  },
  kelp_forest: {
    need: "Some otters swam away. Otto wants to know how many.", // what the place needs, the adventure's premise
    catchphrase: "Hold on, float together!", // how the guide talks here (writing rule 7)
    factSource: "https://discovermagazine.com/planet-earth/sea-otters-hold-hands-while-sleeping-and-they-even-cuddle", // the page that says the guide's fact
  },
  coral_garden: {
    need: "The fish schools keep changing. Clementine needs help to count them.", // what the place needs, the adventure's premise
    catchphrase: "Swim with me!", // how the guide talks here (writing rule 7)
    factSource: "https://kids.nationalgeographic.com/animals/fish/facts/clown-anemonefish", // the page that says the guide's fact
  },
  octopus_cave: {
    need: "Inky's pearl path goes very far. Can you count it?", // what the place needs, the adventure's premise
    catchphrase: "Eight arms, lots of counting!", // how the guide talks here (writing rule 7)
    factSource: "https://en.wikipedia.org/wiki/Octopus", // the page that says the guide's fact
  },

  // Sky Isles (land "sky")
  cloud_meadow: {
    need: "The birds are all mixed up. Bluebell wants to sort them.", // what the place needs, the adventure's premise
    catchphrase: "Let's sort them out!", // how the guide talks here (writing rule 7)
    factSource: "https://www.audubon.org/field-guide/bird/eastern-bluebird", // the page that says the guide's fact
  },
  kite_ridge: {
    need: "Albert's kite strings are tangled. Which one is longest?", // what the place needs, the adventure's premise
    catchphrase: "Let's measure it!", // how the guide talks here (writing rule 7)
    factSource: "https://www.nationalgeographic.com/animals/article/birds-superlatives-animals-spd", // the page that says the guide's fact
  },
  balloon_port: {
    need: "The balloons need ropes. Hummy counts by fives and tens.", // what the place needs, the adventure's premise
    catchphrase: "Quick count, by fives!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/hummingbird", // the page that says the guide's fact
  },
  sundial_peak: {
    need: "The geese fly at the right time. Gus needs the clock read.", // what the place needs, the adventure's premise
    catchphrase: "Right on time!", // how the guide talks here (writing rule 7)
    factSource: "https://www.usgs.gov/publications/trans-himalayan-flights-bar-headed-geese-anser-indicus", // the page that says the guide's fact
  },

  // Sunny Desert (land "desert")
  oasis: {
    need: "Cammie dropped her shapes in the sand. Can you name them?", // what the place needs, the adventure's premise
    catchphrase: "Find the shape!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/camel", // the page that says the guide's fact
  },
  cactus_garden: {
    need: "Rosie's shape signs are mixed up. Which shape is which?", // what the place needs, the adventure's premise
    catchphrase: "Count the sides!", // how the guide talks here (writing rule 7)
    factSource: "https://www.audubon.org/field-guide/bird/greater-roadrunner", // the page that says the guide's fact
  },
  dune_ridge: {
    need: "Finn is tiling his den floor. The tiles must fit.", // what the place needs, the adventure's premise
    catchphrase: "Let's fit them together!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/fennec-fox", // the page that says the guide's fact
  },
  sunset_tent: {
    need: "Tilly has one flatbread and friends to share it with.", // what the place needs, the adventure's premise
    catchphrase: "Fair shares for all!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/node/116", // the page that says the guide's fact
  },

  // Snowy Mountains (land "mountains")
  switchback_trail: {
    need: "The trail markers fell down. Gracie needs them in order.", // what the place needs, the adventure's premise
    catchphrase: "One big step at a time!", // how the guide talks here (writing rule 7)
    factSource: "https://www.nps.gov/noca/learn/nature/mountain-goats.htm", // the page that says the guide's fact
  },
  pine_hollow: {
    need: "Marty is stacking logs for winter. How many in all?", // what the place needs, the adventure's premise
    catchphrase: "Stack them up!", // how the guide talks here (writing rule 7)
    factSource: "https://www.nps.gov/articles/000/romomarmot.htm", // the page that says the guide's fact
  },
  snow_lodge: {
    need: "Luna's snowballs rolled away. How many are left?", // what the place needs, the adventure's premise
    catchphrase: "Let's work it out.", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/snow-leopard", // the page that says the guide's fact
  },
  summit_market: {
    need: "Yuki runs the summit market. Can you pay the right coins?", // what the place needs, the adventure's premise
    catchphrase: "Count your coins!", // how the guide talks here (writing rule 7)
    factSource: "https://en.wikipedia.org/wiki/Domestic_yak", // the page that says the guide's fact
  },

  // Sunny Savanna (land "savanna")
  acacia_shade: {
    need: "Mo is counting nests. There are rows and rows!", // what the place needs, the adventure's premise
    catchphrase: "Rows and rows!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/meerkat", // the page that says the guide's fact
  },
  waterhole: {
    need: "The animals drink in groups. Gigi counts the groups.", // what the place needs, the adventure's premise
    catchphrase: "Groups of the same!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/giraffe", // the page that says the guide's fact
  },
  termite_towers: {
    need: "Ziggy has seeds to share. Everyone gets the same.", // what the place needs, the adventure's premise
    catchphrase: "Share it out!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/zebra", // the page that says the guide's fact
  },
  baobab_bridge: {
    need: "Leo's bridge needs planks. Big facts are easier in parts.", // what the place needs, the adventure's premise
    catchphrase: "Break it into easy parts!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/lion", // the page that says the guide's fact
  },

  // Polar Ice (land "polar")
  igloo_village: {
    need: "Frost is building a new igloo floor. How many ice tiles?", // what the place needs, the adventure's premise
    catchphrase: "Cover every square!", // how the guide talks here (writing rule 7)
    factSource: "https://www.nationalgeographic.com/animals/mammals/facts/arctic-fox", // the page that says the guide's fact
  },
  puffin_cliffs: {
    need: "Poppy cut the fish bar into parts. What part is one?", // what the place needs, the adventure's premise
    catchphrase: "One equal part!", // how the guide talks here (writing rule 7)
    factSource: "https://www.audubon.org/field-guide/bird/atlantic-puffin", // the page that says the guide's fact
  },
  aurora_pond: {
    need: "Bo wants to hop to one half. Where is it?", // what the place needs, the adventure's premise
    catchphrase: "Hop along the floes!", // how the guide talks here (writing rule 7)
    factSource: "https://churchillpolarbears.org/2015/02/polar-bear-skin-is-black/", // the page that says the guide's fact
  },
  whale_bay: {
    need: "Bella's ice bars look different. Are they the same size?", // what the place needs, the adventure's premise
    catchphrase: "Same size, new name!", // how the guide talks here (writing rule 7)
    factSource: "https://www.fisheries.noaa.gov/species/beluga-whale", // the page that says the guide's fact
  },

  // Starlit Space (land "space")
  moon_garden: {
    need: "Journey lands on the nearest crater. Which one is it?", // what the place needs, the adventure's premise
    catchphrase: "Which is closer?", // how the guide talks here (writing rule 7)
    factSource: "https://www.nps.gov/articles/wild-world-of-insects.htm", // the page that says the guide's fact
  },
  planet_parade: {
    need: "The planets go round in a parade. Sage times the trip.", // what the place needs, the adventure's premise
    catchphrase: "How long did it take?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/jaguar", // the page that says the guide's fact
  },
  comet_slide: {
    need: "Echo measured the comet tails. Let's mark them on a line.", // what the place needs, the adventure's premise
    catchphrase: "Mark it on the line!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/parrot", // the page that says the guide's fact
  },
  star_bridge: {
    need: "The star bridge has gaps. Every friend's favour fills one.", // what the place needs, the adventure's premise
    catchphrase: "Find the rule!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/elephant", // the page that says the guide's fact
  },

  // Word Waterfall (land "waterfall")
  rhyme_rocks: {
    need: "Echo's rhyme stones are mixed up. Which ones rhyme?", // what the place needs, the adventure's premise
    catchphrase: "Say it back to me!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/parrot", // the page that says the guide's fact
  },
  drum_ledge: {
    need: "Rhythm wants a drum song. How many beats are in each word?", // what the place needs, the adventure's premise
    catchphrase: "Clap the beats with me!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // the page that says the guide's fact
  },
  sound_pools: {
    need: "Zen's pebbles need a pool. Where do you hear the sound?", // what the place needs, the adventure's premise
    catchphrase: "Listen slowly, one sound at a time.", // how the guide talks here (writing rule 7)
    factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says the guide's fact
  },
  box_bridge: {
    need: "The bridge needs planks. Each sound in a word fills one.", // what the place needs, the adventure's premise
    catchphrase: "One sound in each box!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },
  slide_rapids: {
    need: "Beaker's rafts are apart. Slide the sounds together to make a word.", // what the place needs, the adventure's premise
    catchphrase: "Slide the sounds together!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/monkey", // the page that says the guide's fact
  },
  swap_spring: {
    need: "Pixel changes colour. Can you change one sound in a word?", // what the place needs, the adventure's premise
    catchphrase: "Change one sound, make a new word!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/chameleon", // the page that says the guide's fact
  },

  // Alphabet Orchard (land "orchard")
  letter_garden: {
    need: "Palette's letter fruit fell down. Which basket does each one go in?", // what the place needs, the adventure's premise
    catchphrase: "Trace it with me!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/toucan", // the page that says the guide's fact
  },
  tile_workshop: {
    need: "Beaker has a picture and empty slots. Can you build its word?", // what the place needs, the adventure's premise
    catchphrase: "Let's build a word!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/monkey", // the page that says the guide's fact
  },
  word_ladder: {
    need: "Atlas climbs a word ladder. Each step changes one letter.", // what the place needs, the adventure's premise
    catchphrase: "One step, one new word.", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },
  vowel_switch: {
    need: "Pixel's word signs keep changing. Is the vowel long or short?", // what the place needs, the adventure's premise
    catchphrase: "Listen to the middle sound!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/chameleon", // the page that says the guide's fact
  },
  digraph_docks: {
    need: "Rhythm's boats need names. Some letters stick together in pairs.", // what the place needs, the adventure's premise
    catchphrase: "Two letters, one sound!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // the page that says the guide's fact
  },

  // Storybook Town (land "town")
  sight_word_stones: {
    need: "Zen walks slowly on the word stones. Can you read each one?", // what the place needs, the adventure's premise
    catchphrase: "Look, say, and remember.", // how the guide talks here (writing rule 7)
    factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says the guide's fact
  },
  picture_match_market: {
    need: "Palette's labels came off. Read each word and find its picture.", // what the place needs, the adventure's premise
    catchphrase: "Read it, then find it!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/toucan", // the page that says the guide's fact
  },
  syllable_mill: {
    need: "Atlas carries big word sacks. Split each word into parts to read it.", // what the place needs, the adventure's premise
    catchphrase: "Big words, small parts!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },
  act_it_out_stage: {
    need: "Sage's play needs actors. Read each sentence and act it out.", // what the place needs, the adventure's premise
    catchphrase: "Read it, then act it!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/jaguar", // the page that says the guide's fact
  },
  echo_library: {
    need: "Echo reads a page aloud. Can you read it back to him?", // what the place needs, the adventure's premise
    catchphrase: "Read it again, with me!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/parrot", // the page that says the guide's fact
  },

  // Discovery Grove (land "grove")
  needs_garden: {
    need: "The garden looks tired. Give each living thing what it needs.", // what the place needs, the adventure's premise
    catchphrase: "What does it need to grow?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/butterfly-moth-and-skipper", // the page that says the guide's fact
  },
  habitat_hills: {
    need: "The animals are lost. Help each one find its home.", // what the place needs, the adventure's premise
    catchphrase: "Who lives here?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/chameleon", // the page that says the guide's fact
  },
  seed_trail: {
    need: "Beaker's seeds are not sprouting. Let's test what plants need.", // what the place needs, the adventure's premise
    catchphrase: "Let's test it!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/monkey", // the page that says the guide's fact
  },
  family_nest: {
    need: "The babies are looking for their parents. Can you match them?", // what the place needs, the adventure's premise
    catchphrase: "Let's find the families.", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },

  // Tinker Canyon (land "canyon")
  push_park: {
    need: "Atlas wants to move the carts. Push or pull to reach the flag.", // what the place needs, the adventure's premise
    catchphrase: "Push it, or pull it?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },
  warm_ledge: {
    need: "Zen is too hot in the sun. Can you make some shade?", // what the place needs, the adventure's premise
    catchphrase: "Feel the sun, slowly.", // how the guide talks here (writing rule 7)
    factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says the guide's fact
  },
  glow_cave: {
    need: "The cave is dark. Pixel needs light to see.", // what the place needs, the adventure's premise
    catchphrase: "Let the light shine in!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/chameleon", // the page that says the guide's fact
  },
  drum_hollow: {
    need: "Rhythm wants to send a message across the canyon. Use sound or light!", // what the place needs, the adventure's premise
    catchphrase: "Feel the drum shake!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // the page that says the guide's fact
  },
  materials_market: {
    need: "Beaker's stall is mixed up. Sort things by what they are made of.", // what the place needs, the adventure's premise
    catchphrase: "What is it made of?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/monkey", // the page that says the guide's fact
  },

  // Rainy Wetlands (land "wetlands")
  weather_tower: {
    need: "Rhythm keeps a weather chart. Count the sunny and rainy days.", // what the place needs, the adventure's premise
    catchphrase: "Rain or shine, let's count!", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // the page that says the guide's fact
  },
  sun_moon_hill: {
    need: "Zen watches the sky. Where will the sun be next?", // what the place needs, the adventure's premise
    catchphrase: "Watch the sky, slowly.", // how the guide talks here (writing rule 7)
    factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says the guide's fact
  },
  water_map_bay: {
    need: "Echo flies over the bay. Help him make a map of land and water.", // what the place needs, the adventure's premise
    catchphrase: "Where is the water?", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/parrot", // the page that says the guide's fact
  },
  washaway_banks: {
    need: "The river washes the bank away. Atlas needs it to stay.", // what the place needs, the adventure's premise
    catchphrase: "Let's build it strong.", // how the guide talks here (writing rule 7)
    factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says the guide's fact
  },
};
