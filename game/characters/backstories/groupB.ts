/**
 * Background stories for the animals of Snowy Mountains, Sunny Savanna, Polar Ice, Starlit Space and Word
 * Waterfall, in land order and then area order (story/lands.ts). Writing rules: game/characters/backstory.ts.
 * Each fact repeats or follows the checked fact for that guide in story/lands.ts.
 */

import type { Backstory } from "../backstory"; // the shape and the writing rules

export const GROUP_B: Backstory[] = [
  // Snowy Mountains
  {
    id: "gracie",
    home: "Gracie lives in the Snowy Mountains, on the steep Switchback Trail.",
    story:
      "Gracie loves to climb high and look far. One windy night the trail markers fell down. Now she helps friends put the hundreds, tens and ones back in order.",
    fact: "Mountain goats have soft pads on their hooves that grip the rocks.",
    tryAgain:
      "Gracie once slipped on a big jump. She practised small steps first, one ledge at a time, until the big jump felt easy.",
    loves: "Gracie loves the flat warm rock at the top of the trail, where the sun shines first.",
  },
  {
    id: "marty",
    home: "Marty lives in Pine Hollow, in a cosy burrow under the Snowy Mountains.",
    story:
      "Marty stands on a rock and whistles hello to everyone. Before winter he stacks logs in bundles of ten. He loves to count them out loud with a friend.",
    fact: "Marmots sleep in their burrows through the whole winter.",
    tryAgain:
      "Marty used to lose count of his logs. He started making bundles of ten, and counting got much easier.",
    loves: "Marty loves his round stone by the pines, the best spot for a long whistle.",
  },
  {
    id: "luna",
    home: "Luna lives at the Snow Lodge, high in the Snowy Mountains.",
    story:
      "Luna is quiet and kind, and she keeps the lodge cosy for visitors. When snowballs roll away, she helps count how many are left. She always says, \"Let's work it out.\"",
    fact: "A snow leopard wraps its long, thick tail around itself to keep warm.",
    tryAgain:
      "Luna once had too few ones to take away. She asked a friend, then learned to open a ten. Now she shows others how.",
    loves: "Luna loves curling up by the lodge fire with her fluffy tail around her paws.",
  },
  {
    id: "yuki",
    home: "Yuki runs the Summit Market, at the very top of the Snowy Mountains.",
    story:
      "Yuki sells warm cocoa and soft mittens to tired climbers. She counts every coin slowly and kindly. She likes to help each shopper pay the right amount.",
    fact: "A yak has a long, thick coat that keeps it warm in the snow.",
    tryAgain:
      "Yuki once mixed up her dimes and nickels. She sorted her coins every morning until she knew each one.",
    loves: "Yuki loves the jingle of coins in her little wooden box at the market stall.",
  },

  // Sunny Savanna
  {
    id: "mo",
    home: "Mo lives at Acacia Shade, under a wide tree in the Sunny Savanna.",
    story:
      "Mo pops up tall to watch over the savanna. From up high, he spots weaver-bird nests in neat rows. He counts them by rows and calls out, \"Rows and rows!\"",
    fact: "Meerkats take turns standing guard while the others look for food.",
    tryAgain:
      "Mo used to count the nests one by one and lose his place. He practised counting by rows, and now he keeps track.",
    loves: "Mo loves the cool sand under the acacia tree, perfect for a quick dig.",
  },
  {
    id: "gigi",
    home: "Gigi lives by the Waterhole in the Sunny Savanna.",
    story:
      "Gigi is tall and gentle, and she can see the whole waterhole. She watches animals come to drink in groups of the same size. She likes to count the groups with a friend.",
    fact: "A giraffe has seven bones in its long neck, the same as you.",
    tryAgain:
      "Gigi once counted one group twice. Now she nods at each group as she counts it, slow and steady.",
    loves: "Gigi loves the tender leaves at the very top of the tallest acacia.",
  },
  {
    id: "ziggy",
    home: "Ziggy lives near Termite Towers, in the Sunny Savanna.",
    story:
      "Ziggy is bouncy and full of jokes. He found a big pile of seeds and wanted every friend to get some. So he learned to share them out fairly.",
    fact: "Every zebra has its own stripe pattern. No two are the same.",
    tryAgain:
      "Ziggy's first shares were not fair, and one friend got more. He tried again, one seed each at a time, until the piles matched.",
    loves: "Ziggy loves racing around the tall termite towers and kicking up his heels.",
  },
  {
    id: "leo",
    home: "Leo lives by Baobab Bridge, in the Sunny Savanna.",
    story:
      "Leo is a little lion cub with a warm, proud roar. He wants to build a strong bridge for his family. He fits planks in rows and counts them up.",
    fact: "Lions live together in a family group called a pride.",
    tryAgain:
      "Big facts like seven times eight felt too hard for Leo. He split them into easy parts and practised each part.",
    loves: "Leo loves napping in the shade of the giant baobab tree with his family.",
  },

  // Polar Ice
  {
    id: "frost",
    home: "Frost lives in Igloo Village, on the Polar Ice.",
    story:
      "Frost likes a good plan before she builds. She tiles igloo floors with square blocks of ice. Then she builds a fence all the way around the edge.",
    fact: "The arctic fox is white in winter. In summer its coat turns brown or gray.",
    tryAgain:
      "Frost's first floor had gaps between the tiles. She lined them up again, row by row, until every square was covered.",
    loves: "Frost loves the soft fresh snow outside her igloo, perfect for a nose-first pounce.",
  },
  {
    id: "poppy",
    home: "Poppy lives on Puffin Cliffs, above the cold sea of the Polar Ice.",
    story:
      "Poppy is perky and always ready to help. She brings fish bars home to her friends. She cuts each bar into equal parts so everyone gets a fair share.",
    fact: "A puffin can carry many small fish in its beak at once.",
    tryAgain:
      "Poppy's first cuts were all different sizes. She practised folding the bar first, and her parts came out equal.",
    loves: "Poppy loves her cosy cliff burrow, with a view of the sparkling waves.",
  },
  {
    id: "bo",
    home: "Bo lives by Aurora Pond, on the Polar Ice.",
    story:
      "Bo is a cuddly polar bear cub who loves to explore. He hops across the ice floes on the frozen pond. He likes to find halves and quarters along the way.",
    fact: "A polar bear's fur looks white, but its skin is black.",
    tryAgain:
      "Bo once hopped too far past one half. He counted the floes from zero again, step by step, and landed right.",
    loves: "Bo loves sliding on his tummy under the green glow of the northern lights.",
  },
  {
    id: "bella",
    home: "Bella swims in Whale Bay, along the edge of the Polar Ice.",
    story:
      "Bella sings all day as she swims. She lines up ice bars cut into halves, quarters and eighths. She loves to find bars that are the same size with new names.",
    fact: "Belugas sing so many sounds that sailors called them sea canaries.",
    tryAgain:
      "Bella thought more pieces always meant a bigger bar. She lined the bars up side by side and looked again.",
    loves: "Bella loves blowing bubble rings that float up through the clear water.",
  },

  // Starlit Space
  {
    id: "lumi",
    home: "Lumi lives in the Moon Garden, in Starlit Space.",
    story:
      "Lumi is a soft green moth who dances in the moonlight. She likes to land on the crater that is nearest. She asks every friend, \"Which is closer?\"",
    fact: "A grown-up luna moth has tiny mouthparts and does not eat.",
    tryAgain:
      "Lumi once landed on the far crater by mistake. She learned to look at both craters first, then choose.",
    loves: "Lumi loves drifting in slow circles over the silver moon flowers.",
  },
  {
    id: "orbit",
    home: "Orbit lives at the Planet Parade, in Starlit Space.",
    story:
      "Orbit is a calm owl who stays awake all night. He watches the planets go round in a long parade. He times each trip from start to end.",
    fact: "An owl can turn its head most of the way around.",
    tryAgain:
      "Orbit used to mix up the start time and the end time. He practised saying each one out loud before he counted.",
    loves: "Orbit loves his quiet branch, where he can see every planet in the parade.",
  },
  {
    id: "nova",
    home: "Nova lives by Comet Slide, in Starlit Space.",
    story:
      "Nova is a zippy little bat who loves to swoop. She measures the long tails of comets as they slide by. Then she marks each one on a line plot.",
    fact: "Bats are the only mammals that can fly.",
    tryAgain:
      "Nova's first line plot had marks in the wrong spots. She checked each mark again, one by one, and fixed them.",
    loves: "Nova loves hanging upside down to watch the comets slide past.",
  },
  {
    id: "twinkle",
    home: "Twinkle lives on the Star Bridge, in Starlit Space.",
    story:
      "Twinkle is a firefly who flashes her light in patterns. The Star Bridge has gaps, and patterns help fill them. Friends from every land bring a gift to help.",
    fact: "Each kind of firefly flashes its own pattern of light.",
    tryAgain:
      "Twinkle once lost her place in a long pattern. She practised short patterns first, then made them longer.",
    loves: "Twinkle loves the moment a new star lights up on the bridge.",
  },

  // Word Waterfall
  {
    id: "dash",
    home: "Dash lives at Rhyme Rocks, beside the Word Waterfall.",
    story:
      "Dash bobs up and down on the wet rocks all day. The rushing water echoes every word he says. He loves to find words that rhyme, like cat and hat.",
    fact: "A dipper is a small bird that walks underwater to find food.",
    tryAgain:
      "Dash used to mix up words that only started the same. He listened to the ends of words again and again.",
    loves: "Dash loves his favourite mossy rock, right in the cool spray of the falls.",
  },
  {
    id: "kip",
    home: "Kip lives on Drum Ledge, by the Word Waterfall.",
    story:
      "Kip loves a good beat. He taps the log drums once for each part of a word. He calls friends with a rattle to come and clap along.",
    fact: "A kingfisher dives into the water to catch fish. Its call is a long rattle.",
    tryAgain:
      "Kip once tapped too fast and lost the beats. He slowed down and clapped each part with a friend.",
    loves: "Kip loves the hollow log drum that makes the biggest boom.",
  },
  {
    id: "paddle",
    home: "Paddle lives in the Sound Pools, below the Word Waterfall.",
    story:
      "Paddle is curious about every sound. He drops picture pebbles into three pools. One is for the first sound, one the middle, one the last.",
    fact: "A platypus shuts its eyes and ears under water. It finds food with its bill.",
    tryAgain:
      "Paddle found the middle sound tricky. He learned to say each word slowly, one sound at a time.",
    loves: "Paddle loves the smooth, round pebbles at the bottom of the middle pool.",
  },
  {
    id: "sal",
    home: "Sal swims under Box Bridge, in the Word Waterfall stream.",
    story:
      "Sal is a brave salmon who keeps on going. He helps fix the bridge, one plank for each sound in a word. He likes to say, \"One sound in each box!\"",
    fact: "Salmon leap up waterfalls to swim back to where they were born.",
    tryAgain:
      "Sal could not leap the big step at first. He tried again and again, a little higher each time.",
    loves: "Sal loves the cool, clear pool at the foot of the bridge, where he rests.",
  },
  {
    id: "ripple",
    home: "Ripple lives at Slide Rapids, on the Word Waterfall.",
    story:
      "Ripple giggles all the way down the riverbank. She rides two little rafts, one with a first sound and one with an end sound. When they slide together, they make a word!",
    fact: "River otters like to slide down snowy banks.",
    tryAgain:
      "Ripple once said the sounds too far apart to hear the word. She practised sliding them closer, until they joined.",
    loves: "Ripple loves the slippery mud slide that ends with a big splash.",
  },
  {
    id: "nell",
    home: "Nell lives in Swap Spring, a quiet pool by the Word Waterfall.",
    story:
      "Nell is small and shy, and she loves change. She pops one sound out of a word and puts a new one in. Hat can turn into hot!",
    fact: "A newt can grow back a lost leg.",
    tryAgain:
      "Nell felt too shy to try at first. She practised with one easy word, then another, and grew brave.",
    loves: "Nell loves the tiny bubbles that rise from the bottom of the spring.",
  },
];
