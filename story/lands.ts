/**
 * The lands of the Mathlings World, in story order (design and research: `docs/design/story-bible.md`
 * and `docs/product/world-design.md`). Fourteen lands: eight of math (1 to 8), three of reading
 * (9 to 11: Word Waterfall, Alphabet Orchard, Storybook Town) and three of science (12 to 14:
 * Discovery Grove, Tinker Canyon, Rainy Wetlands). Every id is also in `world/graph.ts` `WORLD_LANDS`.
 *
 * The Jungle is open: its six live places are the world map's regions, with the same ids and skills
 * (`rewards/catalog.ts`). Two of its three new areas (Jaguar Rocks, Hammock Hollow) opened with Wave 1a;
 * the third, Toucan Treetops, is `charted: true`: designed, shown as being painted, and counted toward
 * nothing until it ships (`livePlaces` below is how every reader skips it). Every place carries its
 * subject, its topic card word and its on-ramp warm-up skills (`warmUp`, empty outside the open land).
 * The other thirteen lands are charted: each has
 * its places, guides, vehicle and souvenir decided, and its skills in `skills.ts`; it
 * opens when its skills have activities and its paintings are drawn. What the painters draw (each
 * place's stage and props, each land's palette, motion and sound bed) is in `artDirection.ts`, keyed
 * by the same ids and never loaded by the app.
 *
 * Every guide's fact is a true, child-simple fact about the real animal, with the zoo, aquarium,
 * museum or National Geographic page that says it.
 *
 * Order (Tyler, 2026-10-17: aquatic, flying, desert, mountains): the Coral Reef follows the Jungle
 * because subtraction is the next Grade 1 core; the Sky Isles and the Desert teach the measurement
 * and shape strands; the Mountains carry base ten to 1000; the Savanna's herds and nests are equal
 * groups (multiplication); the Polar Ice's floes cut into equal parts are fractions; Starlit Space is
 * the finale, where every land's souvenir becomes a part of the Star Rocket.
 *
 * Copy follows the writing rules in the bible: short sentences, present tense, "you" and "we", one
 * math word at a time, no idioms, process praise only.
 */

import { REGIONS } from "../rewards/catalog";
import type { Guide, Land, Place } from "./types";

const region = (id: string) => {
  const r = REGIONS.find((x) => x.id === id);
  if (!r) throw new Error(`story: unknown jungle region ${id}`);
  return r;
};

const jungle = (id: string, rest: Omit<Place, "id" | "name" | "skills">): Place => ({
  id,
  name: region(id).name,
  skills: region(id).skills,
  ...rest,
});

const guide = (g: Guide): Guide => g;

/** A cast guide without the catchphrase, which changes with the place (each place's favour has its own). */
type CastGuide = Omit<Guide, "catchphrase">;

/**
 * One cast guide in one place: the animal's shared name, sound and sourced fact, plus this place's
 * catchphrase. Input: the guide's base and the catchphrase. Returns the full Guide. Changes nothing.
 */
const cast = (base: CastGuide, catchphrase: string): Guide => ({ ...base, catchphrase }); // the base with this place's catchphrase

// The cast guides of the World's new areas, each with a fact checked against the page in factSource.
const BEAKER: CastGuide = {
  name: "Beaker the Monkey", // the guide's full name
  animal: "Monkey", // the real animal, for the field journal
  sprite: "beaker", // the cast sprite that plays the guide
  sound: "Ooh!", // Beaker's sound, as in the Jungle
  fact: "Monkeys use their hands and feet to hold things. Some can hold on with their tails too.", // San Diego Zoo: hands, feet, prehensile tails
  factSource: "https://animals.sandiegozoo.org/animals/monkey", // the page that says it
};
const RHYTHM_CALLS: CastGuide = {
  name: "Rhythm the Frog", // the guide's full name
  animal: "Frog", // the real animal
  sprite: "rhythm", // the cast sprite
  sound: "Plip, plop!", // Rhythm's sound, as in the Jungle
  fact: "Each kind of frog has its own call.", // San Diego Zoo: "Each frog species has a different call"
  factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // the page that says it
};
const RHYTHM_TADPOLE: CastGuide = { ...RHYTHM_CALLS, fact: "A frog starts life as a tadpole that swims with a tail." }; // San Diego Zoo: eggs hatch into tadpoles with a tail
const RHYTHM_SKIN: CastGuide = { ...RHYTHM_CALLS, fact: "A frog can soak up water through its skin." }; // San Diego Zoo: frogs "absorb water through wet surfaces"
const ATLAS: CastGuide = {
  name: "Atlas the Gorilla", // the guide's full name
  animal: "Gorilla", // the real animal
  sprite: "atlas", // the cast sprite
  sound: "Hmm-hmm.", // Atlas's sound, as in the Jungle
  fact: "Gorillas build a new nest of leaves to sleep in every night.", // San Diego Zoo: a new nest each night, never the same one twice
  factSource: "https://animals.sandiegozoo.org/animals/gorilla", // the page that says it
};
const PIXEL: CastGuide = {
  name: "Pixel the Chameleon", // the guide's full name
  animal: "Chameleon", // the real animal
  sprite: "pixel", // the cast sprite
  sound: "Blink, blink!", // Pixel's sound, as in the Jungle
  fact: "A chameleon moves each eye on its own. It looks two ways at once.", // San Diego Zoo: rotates and focuses each eye separately
  factSource: "https://animals.sandiegozoo.org/animals/chameleon", // the page that says it
};
const ZEN_HANG: CastGuide = {
  name: "Zen the Sloth", // the guide's full name
  animal: "Sloth", // the real animal
  sprite: "zen", // the cast sprite
  sound: "Mmm, slowly.", // Zen's soft, slow sound
  fact: "A sloth hangs upside down to eat and to sleep.", // Smithsonian's National Zoo: hangs upside down sleeping and eating
  factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says it
};
const ZEN_SWIM: CastGuide = { ...ZEN_HANG, fact: "A sloth moves slowly in the trees, but it is a good swimmer." }; // National Zoo: moves slowly; "surprisingly competent swimmers"
const ECHO: CastGuide = {
  name: "Echo the Parrot", // the guide's full name
  animal: "Parrot", // the real animal
  sprite: "echo", // the cast sprite
  sound: "Squawk!", // Echo's sound, as in Starlit Space
  fact: "Some parrots can learn to copy words they hear.", // San Diego Zoo: African grays mimic hundreds of sounds, some over 700 words
  factSource: "https://animals.sandiegozoo.org/animals/parrot", // the page that says it
};
const PALETTE_BEAK: CastGuide = {
  name: "Palette the Toucan", // the guide's full name
  animal: "Toucan", // the real animal
  sprite: "palette", // the cast sprite
  sound: "Kraa!", // Palette's croaking call
  fact: "A toucan's big beak is light. It can sit on thin branches to reach fruit.", // San Diego Zoo: a light bill lets it perch on the thinnest branches
  factSource: "https://animals.sandiegozoo.org/animals/toucan", // the page that says it
};
const PALETTE_NAILS: CastGuide = { ...PALETTE_BEAK, fact: "A toucan's beak is made of the same stuff as your fingernails." }; // San Diego Zoo: keratin, like our hair and fingernails
const SAGE_SPOTS: CastGuide = {
  name: "Sage the Jaguar", // the guide's full name
  animal: "Jaguar", // the real animal
  sprite: "sage", // the cast sprite
  sound: "Mrrr.", // Sage's sound, as in Starlit Space
  fact: "Every jaguar has its own pattern of spots.", // San Diego Zoo: "Each jaguar's spot pattern is unique"
  factSource: "https://animals.sandiegozoo.org/animals/jaguar", // the page that says it
};
const SAGE_SWIM: CastGuide = { ...SAGE_SPOTS, fact: "Jaguars are strong swimmers and like the water." }; // San Diego Zoo: "They enjoy a good dip and are strong swimmers"
const JOURNEY: CastGuide = {
  name: "Journey the Butterfly", // the guide's full name
  animal: "Butterfly", // the real animal
  sprite: "journey", // the cast sprite
  sound: "Flutter!", // Journey's sound, as in Starlit Space
  fact: "A caterpillar changes into a butterfly inside a hard case.", // San Diego Zoo: a hard casing, the chrysalis, forms around the caterpillar
  factSource: "https://animals.sandiegozoo.org/animals/butterfly-moth-and-skipper", // the page that says it
};

export const LANDS: readonly Land[] = [
  {
    id: "jungle",
    order: 1,
    name: "Mathlings Jungle",
    status: "open",
    teaches: "Counting, comparing, making ten, adding within 20, tens and ones, and what the equals sign means.",
    vehicle: "On foot, along the sandy path, with Newton leading the way.",
    souvenir: "Newton's compass",
    arrival: "Welcome to the jungle! The Mathlings are hiding here.",
    farewell: "You helped every friend in the jungle! Newton's compass shows the way to the sea.",
    places: [
      jungle("number_meadow", {
        subject: "math", // the topic card's subject: the Jungle's
        topic: "Counting", // the topic card over the guide: MATH · Counting
        warmUp: [], // the root area: nothing comes before counting
        guide: guide({
          name: "Beaker the Monkey",
          animal: "Monkey",
          sprite: "beaker",
          sound: "Ooh!",
          catchphrase: "Wow, let's count!",
          fact: "Monkeys use their hands and feet to hold things. Some can hold on with their tails too.",
          factSource: "https://animals.sandiegozoo.org/animals/monkey",
        }),
        need: "Beaker's baskets are empty. Can you fill them?",
        thanks: "My baskets are full! You counted every banana, one at a time.",
      }),
      jungle("fact_forest", {
        subject: "math", // the topic card's subject: the Jungle's
        topic: "Adding to 20", // the topic card over the guide: MATH · Adding to 20
        // How many and two parts of ten before making ten; counting from any number and adding on
        // before counting on from the bigger number (fluency.count_on, Wave 1b), which doubles and
        // adding within 20 build on.
        warmUp: ["number_sense.cardinality", "operations.number_bonds_10", "number_sense.count_sequence", "operations.join_separate_10"],
        guide: guide({
          name: "Rhythm the Frog",
          animal: "Frog",
          sprite: "rhythm",
          sound: "Plip, plop!",
          catchphrase: "Hop, hop, hooray!",
          fact: "A frog starts life as a tadpole that swims with a tail.",
          factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // San Diego Zoo: eggs hatch into tadpoles with gills and a tail
        }),
        need: "Rhythm needs ten on every lily pad row. Let's make ten!",
        thanks: "Every row makes ten! You found the missing part each time.",
      }),
      jungle("place_valley", {
        subject: "math", // the topic card's subject: the Jungle's
        topic: "Tens & Ones", // the topic card over the guide: MATH · Tens & Ones
        warmUp: ["number_sense.cardinality"], // counting how many before teen numbers
        guide: guide({
          name: "Atlas the Gorilla",
          animal: "Gorilla",
          sprite: "atlas",
          sound: "Hmm-hmm.",
          catchphrase: "Let's build it together.",
          fact: "Gorillas build a new nest of leaves to sleep in every night.",
          factSource: "https://animals.sandiegozoo.org/animals/gorilla",
        }),
        need: "Atlas is building a tower. He needs tens and ones.",
        thanks: "The tower stands tall! You put the tens and the ones in their places.",
      }),
      jungle("balance_bay", {
        subject: "math", // the topic card's subject: the Jungle's
        topic: "Equal Sides", // the topic card over the guide: MATH · Equal Sides
        warmUp: ["fluency.add_within_20"], // adding before the equals sign
        guide: guide({
          name: "Pixel the Chameleon",
          animal: "Chameleon",
          sprite: "pixel",
          sound: "Blink, blink!",
          catchphrase: "A puzzle for us!",
          fact: "A chameleon moves each eye on its own. It looks two ways at once.",
          factSource: "https://animals.sandiegozoo.org/animals/chameleon",
        }),
        need: "The seesaw tips! Pixel needs both sides the same.",
        thanks: "The seesaw is balanced! You made both sides equal.",
      }),
      // The Jungle's three new areas (world-design §3 table 1). Jaguar Rocks and Hammock Hollow opened with
      // Wave 1a at interim spots on the journey map, before their stages are painted (contract D1); Toucan
      // Treetops is still designed, being painted, not playable yet.
      jungle("jaguar_rocks", {
        subject: "math", // the topic card's subject: the Jungle's
        // Interim topic: "More & Less" while one more, one less and comparing numbers are what it plays;
        // "Quick Looks" once its quick-looks kinds ship in Wave 1b (contract D1).
        topic: "More & Less", // the topic card: MATH · More & Less
        warmUp: ["number_sense.cardinality"], // counting how many before one more and one less
        guide: guide(cast(SAGE_SPOTS, "One quick look!")), // Sage, whose spots are the quick looks
        need: "Sage shows his spots for a moment. How many did you see?", // what the place needs
        // Interim thanks, like the topic: quick looks have nothing to play until Wave 1b, so the area is
        // helped by one more, one less and comparing numbers (story/progress.ts placeGoal). With the
        // quick-looks kinds it becomes "You saw how many in one quick look!" again.
        thanks: "You found one more, one less, and the bigger number!", // said when the area is helped
      }),
      {
        id: "toucan_treetops", // stable id (docs/curriculum/architecture.md)
        name: "Toucan Treetops", // the area's name
        subject: "math", // the topic card's subject: the Jungle's
        topic: "Patterns & Sorting", // the topic card: MATH · Patterns & Sorting
        warmUp: [], // no on-ramp until it opens
        charted: true, // designed, not playable yet: counts toward nothing
        guide: guide(cast(PALETTE_BEAK, "What comes next?")), // Palette, the artist of colours and patterns
        skills: ["number_sense.match", "patterns.repeat", "patterns.extend_create", "patterns.growing", "data.sort_classify"], // world-design §3: five skills
        need: "Palette paints patterns. Can you see what comes next?", // what the place needs
        thanks: "You found the part that repeats, every time!", // said when the area is helped
      },
      jungle("hammock_hollow", {
        subject: "math", // the topic card's subject: the Jungle's
        topic: "Adding & Taking Away", // the topic card: MATH · Adding & Taking Away
        // Counting how many before adding to and taking from; quick looks before facts to 5, which
        // reads subitize's readiness (Wave 1b E7), so a child who never visited Jaguar Rocks warms up here.
        warmUp: ["number_sense.cardinality", "number_sense.subitize"],
        guide: guide(cast(ZEN_HANG, "Slowly, one at a time.")), // Zen, who drops and gathers coconuts slowly
        need: "Coconuts drop in and roll out. How many does Zen have now?", // what the place needs
        thanks: "You put the parts together, slowly and carefully!", // said when the area is helped; interim until Hop Off the Log (1b) takes some away, then "You counted what came in and what rolled out!"
      }),
    ],
  },
  {
    id: "reef",
    order: 2,
    name: "Coral Reef",
    status: "charted",
    teaches: "Taking away, parts and whole, subtracting within 20, story problems, adding three numbers, counting to 120.",
    vehicle: "Newton's bubble boat, a little submarine that dives below the waves.",
    souvenir: "a shiny shell porthole",
    arrival: "Splash! We are under the sea. Who lives here?",
    farewell: "The reef is bright again! Look, the clouds are calling us up.",
    places: [
      {
        id: "shell_beach",
        name: "Shell Beach",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Taking Away", // the topic card over the guide: MATH · Taking Away
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Shelly the Hermit Crab",
          animal: "Hermit crab",
          sound: "Click, clack!",
          catchphrase: "Let's look in the pools!",
          fact: "A hermit crab lives in an empty shell. When it grows, it moves into a bigger one.",
          factSource: "https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/hermit-crab",
        }),
        skills: ["subtraction.take_away_10", "subtraction.part_whole"],
        need: "The waves took Shelly's shells. How many are left?",
        thanks: "You found how many were left, every time!",
      },
      {
        id: "kelp_forest",
        name: "Kelp Forest",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Subtracting to 20", // the topic card over the guide: MATH · Subtracting to 20
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Otto the Sea Otter",
          animal: "Sea otter",
          sound: "Splish!",
          catchphrase: "Hold on, float together!",
          fact: "Sea otters sleep floating close together. Sometimes two of them hold paws.",
          factSource: "https://discovermagazine.com/planet-earth/sea-otters-hold-hands-while-sleeping-and-they-even-cuddle",
        }),
        skills: ["subtraction.missing_addend", "subtraction.within_20"],
        need: "Some otters swam away. Otto wants to know how many.",
        thanks: "You counted on to find the missing otters!",
      },
      {
        id: "coral_garden",
        name: "Coral Garden",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Story Problems", // the topic card over the guide: MATH · Story Problems
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Clementine the Clownfish",
          animal: "Clownfish",
          sound: "Bloop!",
          catchphrase: "Swim with me!",
          fact: "A clownfish lives in a sea anemone, and the anemone keeps it safe.",
          factSource: "https://kids.nationalgeographic.com/animals/fish/facts/clown-anemonefish",
        }),
        skills: ["operations.story_problems_20", "operations.add_three", "operations.properties"],
        need: "The fish schools keep changing. Clementine needs help to count them.",
        thanks: "You told every fish story with the right numbers!",
      },
      {
        id: "octopus_cave",
        name: "Octopus Cave",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Counting to 120", // the topic card over the guide: MATH · Counting to 120
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Inky the Octopus",
          animal: "Octopus",
          sound: "Wiggle, wiggle!",
          catchphrase: "Eight arms, lots of counting!",
          fact: "An octopus has three hearts. Most of its nerve cells are in its eight arms.",
          factSource: "https://en.wikipedia.org/wiki/Octopus",
        }),
        skills: ["number_sense.count_120", "place_value.ten_more_less"],
        need: "Inky's pearl path goes very far. Can you count it?",
        thanks: "You counted all the way to the end of the path!",
      },
    ],
  },
  {
    id: "sky",
    order: 3,
    name: "Sky Isles",
    status: "charted",
    teaches: "Comparing and measuring length, rulers, telling time, picture and bar graphs, skip counting by 5s and 10s.",
    vehicle: "A striped hot-air balloon that floats up through the clouds.",
    souvenir: "a balloon sail",
    arrival: "Up, up, up! We are above the clouds.",
    farewell: "The sky friends wave goodbye. Down below, the sand is warm and gold.",
    places: [
      {
        id: "cloud_meadow",
        name: "Cloud Meadow",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Graphs", // the topic card over the guide: MATH · Graphs
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Bluebell the Bluebird",
          animal: "Bluebird",
          sound: "Tweet, tweet!",
          catchphrase: "Let's sort them out!",
          fact: "Bluebirds eat many insects. In winter they eat lots of berries too.",
          factSource: "https://www.audubon.org/field-guide/bird/eastern-bluebird",
        }),
        skills: ["data.picture_graph", "data.bar_graph"],
        need: "The birds are all mixed up. Bluebell wants to sort them.",
        thanks: "Your graph shows which group has more!",
      },
      {
        id: "kite_ridge",
        name: "Kite Ridge",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Measuring Length", // the topic card over the guide: MATH · Measuring Length
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Albert the Albatross",
          animal: "Albatross",
          sound: "Whoosh!",
          catchphrase: "Let's measure it!",
          fact: "The wandering albatross has the widest wings of any bird, about 3 meters across.",
          factSource: "https://www.nationalgeographic.com/animals/article/birds-superlatives-animals-spd",
        }),
        skills: ["measurement.compare_length", "measurement.length_units", "measurement.ruler"],
        need: "Albert's kite strings are tangled. Which one is longest?",
        thanks: "You measured end to end, with no gaps!",
      },
      {
        id: "balloon_port",
        name: "Balloon Port",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Skip Counting", // the topic card over the guide: MATH · Skip Counting
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Hummy the Hummingbird",
          animal: "Hummingbird",
          sound: "Hmmmmm!",
          catchphrase: "Quick count, by fives!",
          fact: "A hummingbird can hover in one spot and even fly backwards.",
          factSource: "https://animals.sandiegozoo.org/animals/hummingbird",
        }),
        skills: ["measurement.length_problems", "skip_count.fives_tens"],
        need: "The balloons need ropes. Hummy counts by fives and tens.",
        thanks: "You skip counted every bundle of balloons!",
      },
      {
        id: "sundial_peak",
        name: "Sundial Peak",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Telling Time", // the topic card over the guide: MATH · Telling Time
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Gus the Goose",
          animal: "Bar-headed goose",
          sound: "Honk!",
          catchphrase: "Right on time!",
          fact: "Bar-headed geese fly over the highest mountains in the world.",
          factSource: "https://www.usgs.gov/publications/trans-himalayan-flights-bar-headed-geese-anser-indicus",
        }),
        skills: ["time.hour_half", "time.five_minutes"],
        need: "The geese fly at the right time. Gus needs the clock read.",
        thanks: "You read the clock, hour hand first!",
      },
    ],
  },
  {
    id: "desert",
    order: 4,
    name: "Sunny Desert",
    status: "charted",
    teaches: "Flat and solid shapes, what makes a shape, building shapes, rows and columns, halves, quarters and thirds.",
    vehicle: "A camel caravan across the dunes.",
    souvenir: "a tiled star window",
    arrival: "So sunny! The desert is full of shapes.",
    farewell: "The desert sparkles with shapes. Far away, the mountains have snow.",
    places: [
      {
        id: "oasis",
        name: "Oasis",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Shapes", // the topic card over the guide: MATH · Shapes
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Cammie the Camel",
          animal: "Camel",
          sound: "Hrrumph!",
          catchphrase: "Find the shape!",
          fact: "A camel's hump stores fat. The camel uses it for energy when food is hard to find.",
          factSource: "https://animals.sandiegozoo.org/animals/camel",
        }),
        skills: ["geometry.shapes_2d", "geometry.shapes_3d"],
        need: "Cammie dropped her shapes in the sand. Can you name them?",
        thanks: "You named every shape, even turned around!",
      },
      {
        id: "cactus_garden",
        name: "Cactus Garden",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Shape Sides & Corners", // the topic card over the guide: MATH · Shape Sides & Corners
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Rosie the Roadrunner",
          animal: "Roadrunner",
          sound: "Beep, beep!",
          catchphrase: "Count the sides!",
          fact: "A roadrunner can fly, but it would rather run on its long legs.",
          factSource: "https://www.audubon.org/field-guide/bird/greater-roadrunner",
        }),
        skills: ["geometry.attributes", "geometry.quadrilaterals"],
        need: "Rosie's shape signs are mixed up. Which shape is which?",
        thanks: "You counted the sides and corners to be sure!",
      },
      {
        id: "dune_ridge",
        name: "Dune Ridge",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Building Shapes", // the topic card over the guide: MATH · Building Shapes
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Finn the Fennec Fox",
          animal: "Fennec fox",
          sound: "Yip!",
          catchphrase: "Let's fit them together!",
          fact: "A fennec fox has very big ears. They help it hear and stay cool.",
          factSource: "https://animals.sandiegozoo.org/animals/fennec-fox",
        }),
        skills: ["geometry.compose", "geometry.rows_columns"],
        need: "Finn is tiling his den floor. The tiles must fit.",
        thanks: "Every tile fits, row by row!",
      },
      {
        id: "sunset_tent",
        name: "Sunset Tent",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Equal Shares", // the topic card over the guide: MATH · Equal Shares
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Tilly the Tortoise",
          animal: "Desert tortoise",
          sound: "Slow and steady.",
          catchphrase: "Fair shares for all!",
          fact: "A desert tortoise digs a burrow to hide from the hot sun.",
          factSource: "https://animals.sandiegozoo.org/node/116",
        }),
        skills: ["fractions.halves_quarters", "fractions.thirds"],
        need: "Tilly has one flatbread and friends to share it with.",
        thanks: "Every share is the same size. Fair for everyone!",
      },
    ],
  },
  {
    id: "mountains",
    order: 5,
    name: "Snowy Mountains",
    status: "charted",
    teaches: "Hundreds, tens and ones, comparing big numbers, adding and subtracting within 100 and 1000, coins and money.",
    vehicle: "A little red mountain train that climbs the switchbacks.",
    souvenir: "a brass bell",
    arrival: "Brrr! The mountains are tall. Let's climb!",
    farewell: "We reached the top! From here we can see the wide, warm grass.",
    places: [
      {
        id: "switchback_trail",
        name: "Switchback Trail",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Hundreds", // the topic card over the guide: MATH · Hundreds
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Gracie the Mountain Goat",
          animal: "Mountain goat",
          sound: "Maa!",
          catchphrase: "One big step at a time!",
          fact: "Mountain goats have soft pads on their hooves that grip the rocks.",
          factSource: "https://www.nps.gov/noca/learn/nature/mountain-goats.htm",
        }),
        skills: ["place_value.hundreds", "place_value.compare_three_digit", "place_value.mental_ten_hundred"],
        need: "The trail markers fell down. Gracie needs them in order.",
        thanks: "You put the hundreds, tens and ones in their places!",
      },
      {
        id: "pine_hollow",
        name: "Pine Hollow",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Adding to 100", // the topic card over the guide: MATH · Adding to 100
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Marty the Marmot",
          animal: "Marmot",
          sound: "Wheep!",
          catchphrase: "Stack them up!",
          fact: "Marmots sleep in their burrows through the whole winter.",
          factSource: "https://www.nps.gov/articles/000/romomarmot.htm",
        }),
        skills: ["base_ten.add_100", "base_ten.add_100_regroup"],
        need: "Marty is stacking logs for winter. How many in all?",
        thanks: "You made a new ten when the ones were full!",
      },
      {
        id: "snow_lodge",
        name: "Snow Lodge",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Subtracting to 100", // the topic card over the guide: MATH · Subtracting to 100
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Luna the Snow Leopard",
          animal: "Snow leopard",
          sound: "Prrr.",
          catchphrase: "Let's work it out.",
          fact: "A snow leopard wraps its long, thick tail around itself to keep warm.",
          factSource: "https://animals.sandiegozoo.org/animals/snow-leopard",
        }),
        skills: ["base_ten.subtract_100", "base_ten.add_subtract_1000"],
        need: "Luna's snowballs rolled away. How many are left?",
        thanks: "You took apart a ten when you needed more ones!",
      },
      {
        id: "summit_market",
        name: "Summit Market",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Money", // the topic card over the guide: MATH · Money
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Yuki the Yak",
          animal: "Yak",
          sound: "Mmmrr.",
          catchphrase: "Count your coins!",
          fact: "A yak has a long, thick coat that keeps it warm in the snow.",
          factSource: "https://en.wikipedia.org/wiki/Domestic_yak",
        }),
        skills: ["money.coins", "money.amounts", "operations.two_step"],
        need: "Yuki runs the summit market. Can you pay the right coins?",
        thanks: "You counted the coins, the biggest ones first!",
      },
    ],
  },
  {
    id: "savanna",
    order: 6,
    name: "Sunny Savanna",
    status: "charted",
    teaches: "Odd and even, arrays, equal groups, multiplication facts to 100, sharing and grouping (division).",
    vehicle: "A wobbly safari jeep along the dusty track.",
    souvenir: "a pair of jeep wheels",
    arrival: "Look at the herds! Everyone moves in groups here.",
    farewell: "The herds thank you! The air is getting colder. Snow and ice ahead!",
    places: [
      {
        id: "acacia_shade",
        name: "Acacia Shade",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Odd, Even & Arrays", // the topic card over the guide: MATH · Odd, Even & Arrays
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Mo the Meerkat",
          animal: "Meerkat",
          sound: "Peep!",
          catchphrase: "Rows and rows!",
          fact: "Meerkats take turns standing guard while the others look for food.",
          factSource: "https://animals.sandiegozoo.org/animals/meerkat",
        }),
        skills: ["multiplication.odd_even", "multiplication.arrays"],
        need: "Mo is counting nests. There are rows and rows!",
        thanks: "You counted the rows and added them up!",
      },
      {
        id: "waterhole",
        name: "Waterhole",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Equal Groups", // the topic card over the guide: MATH · Equal Groups
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Gigi the Giraffe",
          animal: "Giraffe",
          sound: "Hmm-mmm.",
          catchphrase: "Groups of the same!",
          fact: "A giraffe has seven bones in its long neck, the same as you.",
          factSource: "https://animals.sandiegozoo.org/animals/giraffe",
        }),
        skills: ["multiplication.equal_groups", "multiplication.facts_2_5_10"],
        need: "The animals drink in groups. Gigi counts the groups.",
        thanks: "You saw equal groups and counted them fast!",
      },
      {
        id: "termite_towers",
        name: "Termite Towers",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sharing & Grouping", // the topic card over the guide: MATH · Sharing & Grouping
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Ziggy the Zebra",
          animal: "Zebra",
          sound: "Neigh!",
          catchphrase: "Share it out!",
          fact: "Every zebra has its own stripe pattern. No two are the same.",
          factSource: "https://animals.sandiegozoo.org/animals/zebra",
        }),
        skills: ["division.share_group", "division.missing_factor", "multiplication.facts_3_4_6"],
        need: "Ziggy has seeds to share. Everyone gets the same.",
        thanks: "You shared fairly, one each, again and again!",
      },
      {
        id: "baobab_bridge",
        name: "Baobab Bridge",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Times Facts", // the topic card over the guide: MATH · Times Facts
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Leo the Lion Cub",
          animal: "Lion",
          sound: "Rrroar!",
          catchphrase: "Break it into easy parts!",
          fact: "Lions live together in a family group called a pride.",
          factSource: "https://animals.sandiegozoo.org/animals/lion",
        }),
        skills: ["multiplication.distributive", "multiplication.facts_7_8_9", "multiplication.fluency_100"],
        need: "Leo's bridge needs planks. Big facts are easier in parts.",
        thanks: "You split the big fact into easy facts!",
      },
    ],
  },
  {
    id: "polar",
    order: 7,
    name: "Polar Ice",
    status: "charted",
    teaches: "Area with tiles, area as rows times columns, perimeter, unit fractions, fractions on the number line, equivalent fractions.",
    vehicle: "A little icebreaker ship through the floating ice.",
    souvenir: "a pair of warm rocket fins",
    arrival: "So cold and so bright! Look at the lights in the sky.",
    farewell: "The aurora glows for you! Up in the sky, the stars are waiting.",
    places: [
      {
        id: "igloo_village",
        name: "Igloo Village",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Area & Perimeter", // the topic card over the guide: MATH · Area & Perimeter
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Frost the Arctic Fox",
          animal: "Arctic fox",
          sound: "Yip, yip!",
          catchphrase: "Cover every square!",
          fact: "The arctic fox is white in winter. In summer its coat turns brown or gray.",
          factSource: "https://www.nationalgeographic.com/animals/mammals/facts/arctic-fox",
        }),
        skills: ["area.tile", "area.multiply", "area.perimeter"],
        need: "Frost is building a new igloo floor. How many ice tiles?",
        thanks: "You covered every square, with no gaps!",
      },
      {
        id: "puffin_cliffs",
        name: "Puffin Cliffs",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Unit Fractions", // the topic card over the guide: MATH · Unit Fractions
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Poppy the Puffin",
          animal: "Atlantic puffin",
          sound: "Purr-uh!",
          catchphrase: "One equal part!",
          fact: "A puffin can carry many small fish in its beak at once.",
          factSource: "https://www.audubon.org/field-guide/bird/atlantic-puffin",
        }),
        skills: ["fractions.unit", "fractions.build"],
        need: "Poppy cut the fish bar into parts. What part is one?",
        thanks: "You built the fraction from equal parts!",
      },
      {
        id: "aurora_pond",
        name: "Aurora Pond",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Fractions on a Line", // the topic card over the guide: MATH · Fractions on a Line
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Bo the Polar Bear Cub",
          animal: "Polar bear",
          sound: "Hruff!",
          catchphrase: "Hop along the floes!",
          fact: "A polar bear's fur looks white, but its skin is black.",
          factSource: "https://churchillpolarbears.org/2015/02/polar-bear-skin-is-black/",
        }),
        skills: ["fractions.number_line", "fractions.compare"],
        need: "Bo wants to hop to one half. Where is it?",
        thanks: "You found each fraction on the line!",
      },
      {
        id: "whale_bay",
        name: "Whale Bay",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Equal Fractions", // the topic card over the guide: MATH · Equal Fractions
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Bella the Beluga",
          animal: "Beluga whale",
          sound: "Wheee-oo!",
          catchphrase: "Same size, new name!",
          fact: "Belugas sing so many sounds that sailors called them sea canaries.",
          factSource: "https://www.fisheries.noaa.gov/species/beluga-whale",
        }),
        skills: ["fractions.equivalent", "fractions.whole_numbers"],
        need: "Bella's ice bars look different. Are they the same size?",
        thanks: "You showed two fractions can be the same size!",
      },
    ],
  },
  {
    id: "space",
    order: 8,
    name: "Starlit Space",
    status: "charted",
    teaches: "Rounding, elapsed time, line plots, number patterns, and a review of every land.",
    vehicle: "The Star Rocket, built from a souvenir from every land.",
    souvenir: "the Star Map",
    arrival: "Blast off! The Mathlings came from the stars. Let's take them home.",
    farewell: "Every Mathling is home! The stars spell a thank you, just for you.",
    places: [
      {
        id: "moon_garden",
        name: "Moon Garden",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Rounding", // the topic card over the guide: MATH · Rounding
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Journey the Butterfly",
          animal: "Butterfly",
          sprite: "journey",
          sound: "Flutter!",
          catchphrase: "Which is closer?",
          fact: "A butterfly can taste with its feet. It lands on a leaf to check it.",
          factSource: "https://www.nps.gov/articles/wild-world-of-insects.htm",
        }),
        skills: ["base_ten.round"],
        need: "Journey lands on the nearest crater. Which one is it?",
        thanks: "You rounded to the closest number!",
      },
      {
        id: "planet_parade",
        name: "Planet Parade",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Elapsed Time", // the topic card over the guide: MATH · Elapsed Time
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Sage the Jaguar",
          animal: "Jaguar",
          sprite: "sage",
          sound: "Mrrr.",
          catchphrase: "How long did it take?",
          fact: "Jaguars are strong swimmers and like the water.",
          factSource: "https://animals.sandiegozoo.org/animals/jaguar",
        }),
        skills: ["time.elapsed"],
        need: "The planets go round in a parade. Sage times the trip.",
        thanks: "You counted on from the start time to the end!",
      },
      {
        id: "comet_slide",
        name: "Comet Slide",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Line Plots", // the topic card over the guide: MATH · Line Plots
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Echo the Parrot",
          animal: "Parrot",
          sprite: "echo",
          sound: "Squawk!",
          catchphrase: "Mark it on the line!",
          fact: "Some parrots can learn to copy words they hear.",
          factSource: "https://animals.sandiegozoo.org/animals/parrot",
        }),
        skills: ["data.line_plot"],
        need: "Echo measured the comet tails. Let's mark them on a line.",
        thanks: "Your line plot shows every comet!",
      },
      {
        id: "star_bridge",
        name: "Star Bridge",
        subject: "math", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Number Patterns", // the topic card over the guide: MATH · Number Patterns
        warmUp: [], // no on-ramp until its land opens
        guide: guide({
          name: "Newton the Elephant",
          animal: "Elephant",
          sprite: "newton",
          sound: "Toot!",
          catchphrase: "Find the rule!",
          fact: "An elephant uses its trunk to smell, drink, lift and touch.",
          factSource: "https://animals.sandiegozoo.org/animals/elephant",
        }),
        skills: ["operations.patterns"],
        need: "The star bridge has gaps. Every friend's favour fills one.",
        thanks: "The bridge is finished! You helped in every land.",
      },
    ],
  },
  {
    id: "waterfall", // world-design §3 land 9
    order: 9, // first reading land
    name: "Word Waterfall", // the land's name
    status: "charted", // designed, being painted
    teaches: "Hearing the sounds in words: rhymes, word beats, first, last and middle sounds, blending, splitting and swapping sounds.", // phonological awareness, RF.K.2
    vehicle: "A leaf raft that floats down the river from the Jungle.", // the short trip there
    souvenir: "a rainbow streamer", // the keepsake for helping every area
    arrival: "Listen! The waterfall sings. Every word here has sounds.", // said on first arrival
    farewell: "You heard every sound! Up the stream, letters grow on trees.", // said when every area is helped
    places: [
      {
        id: "rhyme_rocks", // stable id
        name: "Rhyme Rocks", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Rhymes", // the topic card: READING · Rhymes
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ECHO, "Say it back to me!")), // Echo, who repeats sounds and words
        skills: ["reading.pa.rhyme"], // RF.K.2.a
        need: "Echo's rhyme stones are mixed up. Which ones rhyme?", // what the place needs
        thanks: "Every pair rhymes! You listened to the end of each word.", // said when the area is helped
      },
      {
        id: "drum_ledge", // stable id
        name: "Drum Ledge", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Word Beats", // the topic card: READING · Word Beats
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(RHYTHM_CALLS, "Clap the beats with me!")), // Rhythm, the pond musician
        skills: ["reading.pa.syllable"], // RF.K.2.b
        need: "Rhythm wants a drum song. How many beats are in each word?", // what the place needs
        thanks: "You tapped every beat! Each part of the word got one tap.", // said when the area is helped
      },
      {
        id: "sound_pools", // stable id
        name: "Sound Pools", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "First, Last & Middle Sounds", // the topic card: READING · First, Last & Middle Sounds
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ZEN_HANG, "Listen slowly, one sound at a time.")), // Zen, who listens slowly
        skills: ["reading.pa.initial", "reading.pa.final", "reading.pa.medial"], // RF.K.2.d and RF.1.2.c
        need: "Zen's pebbles need a pool. Where do you hear the sound?", // what the place needs
        thanks: "Every pebble is in its pool! You listened for each sound.", // said when the area is helped
      },
      {
        id: "box_bridge", // stable id
        name: "Box Bridge", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sounds in a Word", // the topic card: READING · Sounds in a Word
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ATLAS, "One sound in each box!")), // Atlas, the builder
        skills: ["reading.pa.segment"], // RF.K.2.d and RF.1.2.d
        need: "The bridge needs planks. Each sound in a word fills one.", // what the place needs
        thanks: "The bridge is whole! You pushed one counter for every sound.", // said when the area is helped
      },
      {
        id: "slide_rapids", // stable id
        name: "Slide Rapids", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Blending Sounds", // the topic card: READING · Blending Sounds
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(BEAKER, "Slide the sounds together!")), // Beaker, the energetic explorer
        skills: ["reading.pa.blend"], // RF.K.2.c
        need: "Beaker's rafts are apart. Slide the sounds together to make a word.", // what the place needs
        thanks: "Splash! You joined the sounds and said the whole word.", // said when the area is helped
      },
      {
        id: "swap_spring", // stable id
        name: "Swap Spring", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Swapping Sounds", // the topic card: READING · Swapping Sounds
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(PIXEL, "Change one sound, make a new word!")), // Pixel, who changes
        skills: ["reading.pa.substitute"], // RF.K.2.e
        need: "Pixel changes colour. Can you change one sound in a word?", // what the place needs
        thanks: "Hat turned into hot! You swapped one sound to make a new word.", // said when the area is helped
      },
    ],
  },
  {
    id: "orchard", // world-design §3 land 10
    order: 10, // second reading land
    name: "Alphabet Orchard", // the land's name
    status: "charted", // designed, being painted
    teaches: "Letters and their sounds, building words from letter tiles, word chains, long and short vowels, and two letters that make one sound.", // print and phonics, RF.K.1, RF.K.3, RF.1.2, RF.1.3
    vehicle: "A pony cart along the orchard lane.", // the short trip there
    souvenir: "an apple-wood steering wheel", // the keepsake for helping every area
    arrival: "Look at the trees! Letters grow here like fruit.", // said on first arrival
    farewell: "Every letter tree is picked! The lane leads into a little town.", // said when every area is helped
    places: [
      {
        id: "letter_garden", // stable id
        name: "Letter Garden", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Letters", // the topic card: READING · Letters
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(PALETTE_BEAK, "Trace it with me!")), // Palette, who traces shapes in the air
        skills: ["reading.print.letters", "reading.phon.letter_sound"], // RF.K.1.d and RF.K.3.a
        need: "Palette's letter fruit fell down. Which basket does each one go in?", // what the place needs
        thanks: "Every letter is in its basket! You matched each letter to its sound.", // said when the area is helped
      },
      {
        id: "tile_workshop", // stable id
        name: "Tile Workshop", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Building Words", // the topic card: READING · Building Words
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(BEAKER, "Let's build a word!")), // Beaker, the experimenter
        skills: ["reading.phon.cvc_build"], // RF.K.3.a-b and RF.1.3.b
        need: "Beaker has a picture and empty slots. Can you build its word?", // what the place needs
        thanks: "You built the word, one sound and one tile at a time!", // said when the area is helped
      },
      {
        id: "word_ladder", // stable id
        name: "Word Ladder", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Word Chains", // the topic card: READING · Word Chains
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ATLAS, "One step, one new word.")), // Atlas, the careful climber
        skills: ["reading.phon.word_chain"], // RF.K.3.d
        need: "Atlas climbs a word ladder. Each step changes one letter.", // what the place needs
        thanks: "You reached the top! Each new word changed just one letter.", // said when the area is helped
      },
      {
        id: "vowel_switch", // stable id
        name: "Vowel Switch", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Long & Short Vowels", // the topic card: READING · Long & Short Vowels
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(PIXEL, "Listen to the middle sound!")), // Pixel, who changes
        skills: ["reading.phon.vowels"], // RF.1.2.a, RF.1.3.c and RF.2.3.b
        need: "Pixel's word signs keep changing. Is the vowel long or short?", // what the place needs
        thanks: "You heard the vowel change, short and then long!", // said when the area is helped
      },
      {
        id: "digraph_docks", // stable id
        name: "Digraph Docks", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Two Letters, One Sound", // the topic card: READING · Two Letters, One Sound
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(RHYTHM_TADPOLE, "Two letters, one sound!")), // Rhythm, by the pond
        skills: ["reading.phon.digraphs"], // RF.1.3.a
        need: "Rhythm's boats need names. Some letters stick together in pairs.", // what the place needs
        thanks: "You found the pairs! Two letters can make one sound.", // said when the area is helped
      },
    ],
  },
  {
    id: "town", // world-design §3 land 11
    order: 11, // third reading land
    name: "Storybook Town", // the land's name
    status: "charted", // designed, being painted
    teaches: "Sight words, reading and matching words, big words in parts, reading sentences, and reading again until it sounds smooth.", // words and text, RF.K.3.c, RF.1.3, RF.K.4, RF.1.4
    vehicle: "A little town tram that rings its bell.", // the short trip there
    souvenir: "a library lantern", // the keepsake for helping every area
    arrival: "Welcome to Storybook Town! Every sign here has words.", // said on first arrival
    farewell: "The whole town reads with you! Next, we explore living things.", // said when every area is helped
    places: [
      {
        id: "sight_word_stones", // stable id
        name: "Sight Word Stones", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sight Words", // the topic card: READING · Sight Words
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ZEN_SWIM, "Look, say, and remember.")), // Zen, who walks slowly
        skills: ["reading.words.sight"], // RF.K.3.c, RF.1.3.g and RF.2.3.f
        need: "Zen walks slowly on the word stones. Can you read each one?", // what the place needs
        thanks: "You read every stone! You know those words at a look.", // said when the area is helped
      },
      {
        id: "picture_match_market", // stable id
        name: "Picture Match Market", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Read & Match", // the topic card: READING · Read & Match
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(PALETTE_NAILS, "Read it, then find it!")), // Palette, the artist
        skills: ["reading.words.decode"], // RF.1.3.b
        need: "Palette's labels came off. Read each word and find its picture.", // what the place needs
        thanks: "Every label is back! You sounded out each word.", // said when the area is helped
      },
      {
        id: "syllable_mill", // stable id
        name: "Syllable Mill", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Big Words", // the topic card: READING · Big Words
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ATLAS, "Big words, small parts!")), // Atlas, who carries the sacks
        skills: ["reading.words.multisyllable"], // RF.1.3.d-f and RF.2.3.c-d
        need: "Atlas carries big word sacks. Split each word into parts to read it.", // what the place needs
        thanks: "You read the big words, one part at a time!", // said when the area is helped
      },
      {
        id: "act_it_out_stage", // stable id
        name: "Act-It-Out Stage", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sentences", // the topic card: READING · Sentences
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(SAGE_SWIM, "Read it, then act it!")), // Sage, the storyteller
        skills: ["reading.text.sentences"], // RF.K.4 and RF.1.4.a
        need: "Sage's play needs actors. Read each sentence and act it out.", // what the place needs
        thanks: "Bravo! You read each sentence and showed what it says.", // said when the area is helped
      },
      {
        id: "echo_library", // stable id
        name: "Echo Library", // the area's name
        subject: "reading", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Read It Again", // the topic card: READING · Read It Again
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ECHO, "Read it again, with me!")), // Echo, who reads prompts again
        skills: ["reading.text.fluency"], // RF.1.4.b-c and RF.2.4.b
        need: "Echo reads a page aloud. Can you read it back to him?", // what the place needs
        thanks: "You read it again, smooth and clear!", // said when the area is helped
      },
    ],
  },
  {
    id: "grove", // world-design §3 land 12
    order: 12, // first science land
    name: "Discovery Grove", // the land's name
    status: "charted", // designed, being painted
    teaches: "What plants and animals need, homes for animals, how many kinds live in a place, how plants grow and spread, and how babies are like their parents.", // life science, K-LS1-1 to 2-LS4-1
    vehicle: "Journey's butterfly glider, floating down the flower path.", // the short trip there
    souvenir: "a pair of petal wings", // the keepsake for helping every area
    arrival: "Smell the flowers! Everything here is alive and growing.", // said on first arrival
    farewell: "The grove is in full bloom! A trail leads into red rock.", // said when every area is helped
    places: [
      {
        id: "needs_garden", // stable id
        name: "Needs Garden", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "What Living Things Need", // the topic card: SCIENCE · What Living Things Need
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(JOURNEY, "What does it need to grow?")), // Journey, the guide of growth
        skills: ["science.life.needs"], // K-LS1-1 and K-ESS3-1
        need: "The garden looks tired. Give each living thing what it needs.", // what the place needs
        thanks: "Everything is growing! You gave each one water, food or light.", // said when the area is helped
      },
      {
        id: "habitat_hills", // stable id
        name: "Habitat Hills", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Homes for Animals", // the topic card: SCIENCE · Homes for Animals
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(PIXEL, "Who lives here?")), // Pixel, who fits in anywhere
        skills: ["science.life.habitats", "science.life.diversity"], // K-ESS3-1 and 2-LS4-1
        need: "The animals are lost. Help each one find its home.", // what the place needs
        thanks: "Every animal is home! You matched each one to its place.", // said when the area is helped
      },
      {
        id: "seed_trail", // stable id
        name: "Seed Trail", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "How Plants Grow", // the topic card: SCIENCE · How Plants Grow
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(BEAKER, "Let's test it!")), // Beaker, the experimenter
        skills: ["science.life.plant_growth", "science.life.seeds_pollen"], // 2-LS2-1 and 2-LS2-2
        need: "Beaker's seeds are not sprouting. Let's test what plants need.", // what the place needs
        thanks: "The seeds sprout! You tested one change at a time.", // said when the area is helped
      },
      {
        id: "family_nest", // stable id
        name: "Family Nest", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Parents & Babies", // the topic card: SCIENCE · Parents & Babies
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ATLAS, "Let's find the families.")), // Atlas, the gentle protector
        skills: ["science.life.parents_young"], // 1-LS3-1, 1-LS1-2 and 1-LS1-1
        need: "The babies are looking for their parents. Can you match them?", // what the place needs
        thanks: "Every baby found its family! You looked for how they are alike.", // said when the area is helped
      },
    ],
  },
  {
    id: "canyon", // world-design §3 land 13
    order: 13, // second science land
    name: "Tinker Canyon", // the land's name
    status: "charted", // designed, being painted
    teaches: "Pushes and pulls, ramps, sunlight and heat, light and shadow, sound and signals, and what things are made of.", // physical science, K-PS2-1 to 2-PS1-4
    vehicle: "A mine cart that rolls down into the canyon.", // the short trip there
    souvenir: "a set of copper gears", // the keepsake for helping every area
    arrival: "Welcome to Tinker Canyon! Here we test how things work.", // said on first arrival
    farewell: "Every workshop hums! Far away, rain clouds gather over the wetlands.", // said when every area is helped
    places: [
      {
        id: "push_park", // stable id
        name: "Push Park", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Pushes & Pulls", // the topic card: SCIENCE · Pushes & Pulls
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ATLAS, "Push it, or pull it?")), // Atlas, the strong one
        skills: ["science.phys.push_pull", "science.phys.ramps"], // K-PS2-1 and K-PS2-2
        need: "Atlas wants to move the carts. Push or pull to reach the flag.", // what the place needs
        thanks: "You moved every cart! A bigger push made it go farther.", // said when the area is helped
      },
      {
        id: "warm_ledge", // stable id
        name: "Warm Ledge", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sun & Heat", // the topic card: SCIENCE · Sun & Heat
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ZEN_HANG, "Feel the sun, slowly.")), // Zen, who rests in the shade
        skills: ["science.phys.sun_warmth", "science.matter.heat_change"], // K-PS3-1, K-PS3-2 and 2-PS1-4
        need: "Zen is too hot in the sun. Can you make some shade?", // what the place needs
        thanks: "You made cool shade! The sun warms what it shines on.", // said when the area is helped
      },
      {
        id: "glow_cave", // stable id
        name: "Glow Cave", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Light", // the topic card: SCIENCE · Light
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(PIXEL, "Let the light shine in!")), // Pixel, with eyes that look two ways
        skills: ["science.phys.light", "science.phys.light_materials"], // 1-PS4-2 and 1-PS4-3
        need: "The cave is dark. Pixel needs light to see.", // what the place needs
        thanks: "You lit the cave! Some things let light through, and some block it.", // said when the area is helped
      },
      {
        id: "drum_hollow", // stable id
        name: "Drum Hollow", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sound & Signals", // the topic card: SCIENCE · Sound & Signals
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(RHYTHM_CALLS, "Feel the drum shake!")), // Rhythm, the musician
        skills: ["science.phys.sound", "science.phys.signals"], // 1-PS4-1 and 1-PS4-4
        need: "Rhythm wants to send a message across the canyon. Use sound or light!", // what the place needs
        thanks: "Your signal reached across! Sound comes from things that shake.", // said when the area is helped
      },
      {
        id: "materials_market", // stable id
        name: "Materials Market", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Materials", // the topic card: SCIENCE · Materials
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(BEAKER, "What is it made of?")), // Beaker, the scientist
        skills: ["science.matter.properties", "science.matter.choose", "science.matter.rebuild"], // 2-PS1-1, 2-PS1-2 and 2-PS1-3
        need: "Beaker's stall is mixed up. Sort things by what they are made of.", // what the place needs
        thanks: "You sorted and tested every piece! Now we can build with them.", // said when the area is helped
      },
    ],
  },
  {
    id: "wetlands", // world-design §3 land 14
    order: 14, // third science land
    name: "Rainy Wetlands", // the land's name
    status: "charted", // designed, being painted
    teaches: "Weather and getting ready for it, patterns of the sun, moon and seasons, maps of land and water, and how wind and water change the land.", // earth and space science, K-ESS2-1 to 2-ESS2-3
    vehicle: "A lily-pad canoe that paddles through the reeds.", // the short trip there
    souvenir: "a weather vane", // the keepsake for helping every area
    arrival: "Pitter, patter! Rain falls on the wetlands. Let's watch the sky.", // said on first arrival
    farewell: "The sky is clear and bright! You watched it carefully every day.", // said when every area is helped
    places: [
      {
        id: "weather_tower", // stable id
        name: "Weather Tower", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Weather", // the topic card: SCIENCE · Weather
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(RHYTHM_SKIN, "Rain or shine, let's count!")), // Rhythm, who loves the rain
        skills: ["science.earth.weather"], // K-ESS2-1 and K-ESS3-2
        need: "Rhythm keeps a weather chart. Count the sunny and rainy days.", // what the place needs
        thanks: "Your tally shows the weather! You counted every day.", // said when the area is helped
      },
      {
        id: "sun_moon_hill", // stable id
        name: "Sun & Moon Hill", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Sun, Moon & Seasons", // the topic card: SCIENCE · Sun, Moon & Seasons
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ZEN_SWIM, "Watch the sky, slowly.")), // Zen, the patient watcher
        skills: ["science.space.sky_patterns"], // 1-ESS1-1 and 1-ESS1-2
        need: "Zen watches the sky. Where will the sun be next?", // what the place needs
        thanks: "You found the sky's pattern! It comes again and again.", // said when the area is helped
      },
      {
        id: "water_map_bay", // stable id
        name: "Water Map Bay", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Land & Water", // the topic card: SCIENCE · Land & Water
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ECHO, "Where is the water?")), // Echo, who flies over the bay
        skills: ["science.earth.water_maps"], // 2-ESS2-2 and 2-ESS2-3
        need: "Echo flies over the bay. Help him make a map of land and water.", // what the place needs
        thanks: "Your map shows every pond and river!", // said when the area is helped
      },
      {
        id: "washaway_banks", // stable id
        name: "Washaway Banks", // the area's name
        subject: "science", // the topic card's subject: the land's (world/graph.ts WORLD_LANDS)
        topic: "Wind & Water Change Land", // the topic card: SCIENCE · Wind & Water Change Land
        warmUp: [], // no on-ramp until its land opens
        guide: guide(cast(ATLAS, "Let's build it strong.")), // Atlas, the builder
        skills: ["science.earth.erosion"], // 2-ESS2-1, 2-ESS1-1 and K-ESS2-2
        need: "The river washes the bank away. Atlas needs it to stay.", // what the place needs
        thanks: "The bank holds! Your rocks and plants keep the land in place.", // said when the area is helped
      },
    ],
  },
];

/**
 * The places of a land that count today: every place except a charted area of an open land.
 * Input: a land. Returns its places in story order without the `charted` ones. Changes nothing.
 * Every reader that counts, stamps, narrates or opens places goes through this, so a charted area
 * counts toward nothing until it ships.
 */
export function livePlaces(land: Land): Place[] {
  return land.places.filter((p) => !p.charted); // drop the designed-but-not-playable areas
}

export function landById(id: string): Land | undefined {
  return LANDS.find((l) => l.id === id);
}
