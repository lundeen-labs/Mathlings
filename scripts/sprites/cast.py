"""The jungle cast and every sprite sequence, written the way Tyler's BrainBuddies spec writes them.

The spec's method (BrainBuddies-spec.txt, "Animal Avatar Animation States" and "Key Prompting
Strategy"): each animal is drawn once in a "clean detailed illustration style", then every frame of a
sequence is a prompt that starts "Same <animal>" and changes only the action, on a transparent
background, saved as <animal>_<sequence>_NN and cycled in order. Frame counts follow the spec where it
states them (idle breathing 4, welcome 6, leaves 6, butterfly 8, sunbeams 4) and scale with the spec's
durations elsewhere (1.5-2 s -> 4 frames, 2.5-3 s -> 6, 3.5-4 s -> 8). The monkey's breathing and
welcome frames are the spec's own prompts; the other animals and sequences follow the same pattern with
each animal's "Core Animation Theme" and trigger gestures from the spec.
"""

# Look: Lucas & Friends (RV AppStudios). Glossy airbrushed 2.5D cartoon, chibi proportions (head about as
# big as the body), huge shiny eyes with large white catchlights, clean soft dark-brown outline, smooth
# gradient shading with a soft rim light, saturated candy colours, soft plush-toy surfaces.
import re

STYLE = (
    "cute chibi cartoon character in the style of a modern preschool kids YouTube cartoon, glossy airbrushed 2.5D look, "
    "smooth soft gradient shading with gentle highlights and a soft rim light, clean soft dark brown outline, "
    "oversized round head about as big as the body, small rounded body, huge shiny eyes with big white sparkle highlights, "
    "rosy cheeks, wide happy open smile, bright saturated candy colors, smooth simplified clean surfaces with no fur strands or hair texture, vector-clean shapes, "
    "full body visible, centered, facing the viewer, plain pure white background, no text, no frame"
)

# id -> (spec name, the description every frame repeats)
CAST = {
    "beaker": ("Curious Monkey", "curious orange monkey with round scientist goggles on his forehead and a small white lab coat, "
               "peach face, long curly tail"),
    "newton": ("Wise Elephant", "wise light blue baby elephant wearing a dark purple graduation cap with a golden tassel, "
               "lavender inner ears, kind patient eyes"),
    "palette": ("Creative Toucan", "creative teal toucan with a big orange beak splattered with colorful paint dots, "
                "lemon yellow chest, perched on a short branch"),
    "sage": ("Story Jaguar", "friendly golden jaguar cub with dark spots wearing round reading glasses, peach muzzle, "
             "holding a small storybook"),
    "rhythm": ("Musical Frog", "cheerful mint green frog with big round eyes and a pale yellow belly, sitting on a lily pad"),
    "zen": ("Gentle Sloth", "gentle peach-brown sloth with a calm sleepy smile hanging by one arm from a single short isolated branch, no trees, no leaves, no scenery"),
    "echo": ("Bright Parrot", "bright coral pink parrot with yellow and sky blue wings and a small crest, perched on a short branch"),
    "atlas": ("Strong Gorilla", "gentle big soft purple gorilla with a peach face and chest, kind eyes, sitting"),
    "pixel": ("Clever Chameleon", "clever aqua turquoise chameleon with a curled tail and big swivel eye, on a short branch"),
    "journey": ("Happy Butterfly", "happy butterfly with a small smiling lavender body, big wings in coral pink, lemon yellow "
                "and soft purple with round spots"),
}

# Per-animal gestures taken from the spec's trigger lines (success, struggle, hint, signature habit).
GESTURE = {
    "beaker": dict(cheer="jumping up with arms raised", big="doing a happy backflip", nod="clapping his hands",
                   point="pointing forward encouragingly", think="scratching his chin thoughtfully",
                   wave="waving one arm high", habit="scratching his head curiously", demo="holding up a magnifying glass"),
    "newton": dict(cheer="raising his trunk high in approval", big="adjusting his graduation cap proudly and trumpeting",
                   nod="giving an approving nod", point="gently tapping forward with his trunk tip",
                   think="touching his trunk to his chin, thinking", wave="waving his trunk hello",
                   habit="slowly swaying his trunk", demo="counting on the tip of his trunk"),
    "palette": dict(cheer="spreading both wings in a graceful flourish", big="splashing colorful paint dots into the air",
                    nod="bowing like an artist", point="pointing with its beak", think="tilting its head with a question",
                    wave="waving one wing", habit="fluffing its feathers", demo="painting a stroke with its wing tip"),
    "sage": dict(cheer="pouncing playfully with paws up", big="striking a proud victory pose with the book held high",
                 nod="doing a storyteller bow", point="pointing with one paw", think="peering over its glasses curiously",
                 wave="waving one paw", habit="turning a page of the storybook", demo="opening the storybook toward the viewer"),
    "rhythm": dict(cheer="hopping up happily", big="dancing with both arms up and musical notes around", nod="tapping a foot to a beat",
                   point="pointing forward with one hand", think="tilting its head and puffing its throat",
                   wave="waving one hand", habit="puffing its throat like a drum", demo="hopping forward one lily pad"),
    "zen": dict(cheer="smiling slowly with closed eyes", big="hanging upside down and smiling peacefully",
                nod="slowly nodding", point="slowly reaching out one arm", think="breathing in slowly with eyes closed",
                wave="slowly waving its free arm", habit="stretching slowly", demo="slowly showing a deep breath"),
    "echo": dict(cheer="flapping both wings happily", big="spinning with wings wide and feathers fluffed",
                 nod="bobbing its head", point="pointing with one wing", think="tilting its head and listening",
                 wave="waving one wing", habit="bobbing its head", demo="opening its beak to speak clearly"),
    "atlas": dict(cheer="raising both fists gently in joy", big="lifting a bundle of bamboo high over his head",
                  nod="giving a thumbs up", point="pointing forward carefully", think="scratching his head gently",
                  wave="waving one big hand", habit="patting his chest softly", demo="carefully stacking a bamboo stick"),
    "pixel": dict(cheer="turning bright golden yellow with delight", big="turning rainbow colored with its tail curled high",
                  nod="nodding its head", point="pointing with its tail tip", think="tilting its head with one eye swiveled",
                  wave="waving one front foot", habit="curling and uncurling its tail", demo="changing to a lemon yellow color"),
    "journey": dict(cheer="fluttering up with wings wide", big="flying in a loop with sparkles trailing", nod="dipping gracefully",
                    point="pointing with one antenna", think="hovering softly with wings half closed",
                    wave="waving one wing tip", habit="opening and closing its wings slowly", demo="floating upward gently"),
}


# Breathing and blinking must barely change the picture (spec: "each frame needs to be different
# enough to suggest movement but similar enough to maintain continuity").
STILL = ("exactly the same pose, head angle, face, the same happy open smile, open eyes and expression as the picture, "
         "no breath clouds, no added effects; ")


def sequences(a: str) -> dict[str, list[str]]:
    g = GESTURE[a]
    return {
        "idle": [STILL + p for p in [
            "completely unchanged resting pose with arms relaxed at the sides, idle breathing position 1 of 4",
            "the chest is slightly expanded, continuing breath cycle, idle breathing position 2 of 4",
            "the chest is gently fully expanded at peak breath intake, shoulders raised a tiny bit, idle breathing position 3 of 4",
            "the chest settles back to natural, completing breath cycle, idle breathing position 4 of 4",
        ]],
        "blink": [STILL + "the only change is that both eyes are gently closed in a blink"],
        "gesture": [f"beginning {g['habit']}", g["habit"], f"still {g['habit']}, content", "returning to natural position"],
        "welcome": [
            "noticing the child's approach, head turning toward viewer, welcome gesture beginning, frame 1 of 6",
            "with brightening expression, eyes widening with recognition, welcome frame 2 of 6",
            f"{g['wave']}, friendly welcome wave starting, welcome frame 3 of 6",
            "with both arms raised in enthusiastic welcome, peak greeting position, welcome frame 4 of 6",
            "lowering arms while maintaining friendly expression, welcome gesture completing, welcome frame 5 of 6",
            "returning to attentive position with empty hands, smiling at the viewer, ready to play, welcome frame 6 of 6",
        ],
        "demonstrate": [
            "looking down at an activity in front of it, curious, demonstration frame 1 of 6",
            f"{g['demo']}, demonstration frame 2 of 6",
            f"{g['demo']}, clearly showing how, demonstration frame 3 of 6",
            f"{g['point']}, inviting the child, demonstration frame 4 of 6",
            "smiling and nodding encouragingly at the viewer, demonstration frame 5 of 6",
            "returning to attentive position, ready, demonstration frame 6 of 6",
        ],
        "celebrate1": ["smiling brightly, small celebration frame 1 of 4", f"{g['nod']}, frame 2 of 4",
                       f"{g['nod']} with a happy grin, frame 3 of 4", "settling back happily, frame 4 of 4"],
        "celebrate2": ["crouching slightly with excitement, celebration frame 1 of 6", f"beginning {g['cheer']}, frame 2 of 6",
                       f"{g['cheer']} at its peak, frame 3 of 6", f"still {g['cheer']}, very happy, frame 4 of 6",
                       "coming back down with a big grin, frame 5 of 6", "in its natural pose again, beaming at the viewer, frame 6 of 6"],
        "celebrate3": ["gasping with delight, eyes sparkling, big celebration frame 1 of 8", "crouching to spring, frame 2 of 8",
                       f"beginning {g['big']}, frame 3 of 8", f"{g['big']}, frame 4 of 8", f"{g['big']} at the peak, frame 5 of 8",
                       f"finishing {g['big']}, frame 6 of 8", "landing with arms wide and a huge smile, frame 7 of 8",
                       "proud and happy in natural position, frame 8 of 8"],
        "encourage": ["looking at the viewer with a warm gentle smile, encouragement frame 1 of 4",
                      "giving a soft reassuring nod, frame 2 of 4", f"{g['point']}, frame 3 of 4",
                      "smiling warmly, ready to try again, frame 4 of 4"],
        "hint": ["leaning forward helpfully, hint frame 1 of 6", f"{g['think']}, frame 2 of 6",
                 f"{g['think']}, an idea forming, frame 3 of 6", "smiling delightedly with a happy new idea, frame 4 of 6",
                 f"{g['point']} to show the way, frame 5 of 6", "smiling helpfully at the viewer, frame 6 of 6"],
        "support": ["calm with soft eyes, support frame 1 of 8", "breathing in slowly, chest rising, frame 2 of 8",
                    "holding a calm deep breath, frame 3 of 8", "breathing out slowly, relaxed, frame 4 of 8",
                    "placing a hand on its heart kindly, frame 5 of 8", f"{g['point']} gently, frame 6 of 8",
                    "giving a warm reassuring smile, frame 7 of 8", "calm and ready together, frame 8 of 8"],
        "attention": [f"{g['wave']} playfully to get attention, frame 1 of 4", f"{g['wave']} higher, frame 2 of 4",
                      "leaning toward the viewer with a playful grin, frame 3 of 4",
                      "returning to its natural pose, smiling at the viewer, frame 4 of 4"],
    }


def base_prompt(a: str) -> str:
    return f"A {CAST[a][1]}, {STYLE}"


# What each animal must keep, named exactly. A generic "outfit" dressed Sage in jackets and shirts (9 of
# 32 re-rolls on 2026-10-17), and Palette lost its toucan beak in 4 of 5, so the identifying parts are spelled out.
BARE = "bare body with no clothes, hats or accessories"
# The props each animal is drawn with stay in every frame: the playtest audit of 2026-10-17 found Pixel,
# Palette, Echo and Zen dropping their branch and Rhythm its lily pad between frames, Palette drawn with a
# narrow black crow's beak in 20 of 61 frames, and Atlas the gorilla given a curly monkey tail in 6.
KEEP = {
    "beaker": "white lab coat, goggles on its head and no other clothes",
    "newton": f"dark purple graduation cap with a golden tassel and an otherwise {BARE}",
    "sage": "round reading glasses, storybook and a bare spotted body with no clothes or hats",
    "palette": "very big curved bright orange toucan beak covered in colorful paint splatter dots with a black tip "
               f"(the same big orange beak in every view, also from the front), the short branch it perches on and a {BARE}",
    "echo": f"short branch it perches on and a {BARE}",
    "pixel": f"curled tail, the short branch it stands on and a {BARE}",
    "zen": f"short branch it hangs from by one arm and a {BARE}",
    "rhythm": f"green lily pad it sits on and a {BARE}",
    "atlas": f"tailless gorilla body (gorillas have no tail) and a {BARE}",
}


# How the frame is seen. Asked for a front view, the toucan turned its beak toward the viewer and the
# model drew it as a narrow black crow's beak (6 of 56 frames on 2026-10-17); its base is three-quarter.
VIEW = {"palette": "Same three-quarter side view as the picture with the big orange beak pointing to the right, eyes looking at the viewer"}


def frame_prompt(a: str, phrase: str) -> str:
    noun = CAST[a][0].split()[-1].lower()
    # The "frame N of M" counters keep the spec's sequence wording readable in this file, but an image
    # model draws them as lettering, so they are dropped from what is sent.
    action = re.sub(r",?\s*(?:[a-z ]+ )?(?:frame|position) \d+ of \d+", "", phrase).strip(" ,")
    # Naming an "outfit" makes the edit model dress animals that have none (Pixel gained shirts, hats
    # and overalls in 16 of 61 frames on 2026-10-17), so every animal is told exactly what it wears.
    keep = KEEP.get(a, BARE)
    view = VIEW.get(a, "Front view, still facing the viewer")
    return (f"Same {noun} with exactly the same design, colors, {keep} and art style, {action}. "
            f"{view}. Keep the character the same size and in the same place in the "
            "picture, with the whole body inside the picture and empty white space below the feet, "
            "keep the same glossy chibi cartoon style, outline and shading, plain pure white background, "
            "no text, no letters, no captions, no extra objects.")


# The jungle environment, as the spec's "Core Jungle Environment Prompts" list it.
# Repainted on 2026-10-17 in the same words as the journey map, so the map, every activity's scene and
# the animals read as one world (the first set was a detailed painterly rainforest next to chibi animals).
BACKGROUND = ("A jungle clearing for a preschool kids game, seen at a gentle three-quarter angle, lush rounded jungle "
              "plants, ferns and big glossy leaves around the edges, a soft leafy canopy along the top, warm sunlight, "
              "a calm open space in the middle. Glossy airbrushed 2.5D cartoon look exactly like a modern preschool kids "
              "YouTube cartoon, smooth soft gradient shading, clean soft dark brown outlines on every object, bright "
              "saturated candy colors, simplified rounded shapes, no text, no animals, no characters, no people")

# One base background per scene: the spec's prompt, plus the place each map station is named for.
SCENES = {
    "journey": "",
    "grove": ", short banana trees with big yellow banana bunches around the clearing and a sandy path",
    "pond": ", a round lily pond with green lily pads and pink water lilies in the clearing",
    "cliffs": ", rocky cliffs with tall green bamboo around the clearing",
    "river": ", a blue jungle river with grey stepping stones through the clearing",
}

# The spec's four sunbeam phases ("Ambient Light Filtering (4 sprites needed)"), drawn on each scene.
SUNBEAMS = [
    "soft sunbeams filtering through jungle canopy, light rays at normal intensity",
    "the same sunbeams slightly brighter, gentle light intensity increase",
    "the same sunbeams at peak brightness, maximum light filtering effect",
    "the same sunbeams returning to normal intensity, completing light cycle",
]

# The playtest audit of 2026-10-17 found the overlays drawn as detailed painterly scenes next to the
# glossy chibi cast, cut off at the canvas edge (leaves, the pour) and shipped on opaque backgrounds
# (vine lab, bark tree; both removed from the game later that day). Each is now one isolated prop with
# white space all round, in the cast's style. Leaves and butterfly draw only their base here: pack.py
# makes their frames (a sway, a wing flap) so the loop can never change composition.
PROP_STYLE = ("glossy chibi cartoon style like the animals, thick soft dark outline, bright candy colors, smooth airbrushed "
              "shading, one isolated object with nothing else, no trees, no ground, no scenery, the whole object inside "
              "the picture with white space on every side, plain pure white background")
OVERLAYS = {
    "leaves": (f"A small cluster of five big rounded tropical leaves hanging from a short curling vine, {PROP_STYLE}",
               ["swaying gently left, soft breeze effect", "swaying slightly more left, continuing gentle breeze motion",
                "at maximum left sway position, gentle breeze peak", "swaying back toward center, returning from left position",
                "swaying gently right, opposite direction breeze", "returning to center position, completing sway cycle"]),
    "butterfly": (f"A small cute cartoon butterfly seen from the front with a round sky blue body, big orange and yellow "
                  f"wings with round spots and two curly antennae, {PROP_STYLE}",
                  ["with wings spread wide", "with wings at 45-degree up angle, wing flap motion",
                   "with wings nearly closed upward, mid-flap position", "with wings completely closed upward, flap peak",
                   "with wings opening downward, beginning down-stroke", "with wings at 45-degree down angle, continuing down-stroke",
                   "with wings spread wide downward, down-stroke complete", "returning to neutral wing position, completing flight cycle"]),
    # "Tree-Mounted Beakers with Bubbling (4 sprites)"
    "bubbling": (f"Two round glass beakers with colorful liquid standing side by side on a short wooden shelf, {PROP_STYLE}",
                 ["clear liquid inside", "small bubbles starting to form, gentle chemical reaction",
                  "active bubbling with bubbles rising just above the beakers, full chemical reaction in progress",
                  "returning to gentle bubbling, completing reaction cycle"]),
}

# The journey map, painted as ONE scene in the cast's own style (Tyler, 2026-10-17: "make the whole
# environment like the activities are actually part of the environment itself ... make all the elements
# look universal"). It is drawn over a layout sketch (scripts/sprites/map_sketch.py) so each place lands
# exactly where the app puts its station on the trail.
MAP = ("Turn this rough layout sketch into a finished illustrated jungle world map for a preschool kids game, seen from "
       "above at a gentle three-quarter angle. Keep every place exactly where it is in the sketch: the winding light "
       "sandy dirt path with a soft worn edge, a banana grove of short banana trees with big yellow banana bunches "
       "around the path at the lower left, a round lily pond with green lily pads and pink water lilies, a rocky cliff "
       "with tall green bamboo, and a blue jungle river with grey stepping stones where the path crosses it. Lush "
       "rounded jungle plants, ferns and big glossy leaves fill the rest, a soft leafy canopy along the top edge, warm "
       "sunlight. Glossy airbrushed 2.5D cartoon look exactly like a modern preschool kids YouTube cartoon, smooth soft "
       "gradient shading, clean soft dark brown outlines on every object, bright saturated candy colors, simplified "
       "rounded shapes, no text, no letters, no signs, no animals, no characters, no people")



# ---- The world, designed (concept art brief, 2026-10-17) -------------------------------------------------
# Tyler asked for a storybook adventure map "like Dora the Explorer or Adapted Mind": every place is a
# scene the child goes to, and each guide lives IN its place (Rhythm on a lily pad in the pond, Beaker in
# his banana grove). The world is painted first, freely; the app then reads where each place's stage is
# from the chosen painting (worldmap/journey.ts), instead of the painting being squeezed onto a sketch.
# Each place has an empty STAGE in the middle (a platform, a giant lily pad, a ledge, a seesaw log) where
# the animated guide sprite stands, so the animal belongs to the scenery.
WORLD_STYLE = ("Glossy airbrushed 2.5D cartoon look exactly like a modern preschool kids YouTube cartoon, smooth soft "
               "gradient shading, clean soft dark brown outlines on every object, bright saturated candy colors, simplified "
               "rounded chunky shapes, warm sunny light. Absolutely no words, labels, letters or writing anywhere in the picture, no signs, no animals, no characters, no people")
PLACES = {
    "number_meadow": "Banana Grove: a sunny round clearing ringed by tall banana trees heavy with bright yellow banana bunches, "
                     "with an empty round wooden platform stage in the middle of the clearing",
    "fact_forest": "Lily Pond: a large round blue pond with one giant empty green lily pad in its centre, smaller lily pads, "
                   "pink water lilies and cattails at the edge",
    "place_valley": "Tower Cliffs: tall stacked rounded sandstone cliffs with an empty flat grassy ledge halfway up, and tall "
                    "green bamboo stalks beside them",
    "balance_bay": "Seesaw River: a sparkling blue river with round grey stepping stones and an empty wooden log seesaw "
                   "balanced on a mossy rock beside the water",
}
WORLD_MAP = {
    "landscape": ("A storybook adventure map of a jungle for a preschool kids game, like the map in a kids explorer cartoon, "
                  "seen from above at a gentle tilt. A wide winding sandy path enters at the bottom left, visits four big "
                  "clearly separate places and leaves at the right edge. Bottom left: " + PLACES["number_meadow"] + ". Top left: "
                  + PLACES["fact_forest"] + ". Top right: " + PLACES["place_valley"] + ". Bottom right: " + PLACES["balance_bay"]
                  + ". Between the places: lush rounded jungle plants, ferns, flowers, big glossy leaves and a few palm trees, "
                  "a leafy canopy framing the top corners. " + WORLD_STYLE),
    "portrait": ("A tall storybook adventure map of a jungle for a preschool kids game, like the map in a kids explorer cartoon, "
                 "seen from above at a gentle tilt. A wide winding sandy path enters at the bottom and zigzags up through four big "
                 "clearly separate places, one above the other. Bottom: " + PLACES["number_meadow"] + ". Above it: "
                 + PLACES["fact_forest"] + ". Above that: " + PLACES["place_valley"] + ". Top: " + PLACES["balance_bay"]
                 + ". Between the places: lush rounded jungle plants, ferns, flowers and big glossy leaves. " + WORLD_STYLE),
}
# The scene behind each activity: a close-up of the same place, the stage on the left where the guide stands,
# and a calm open middle where the board sits.
WORLD_SCENE = {rid: ("A close-up storybook scene of one place in a jungle for a preschool kids game, eye level. " + place
                     + ". The empty stage is on the left third of the picture; the middle and right are a calm open soft "
                     "space with gentle plants at the edges. " + WORLD_STYLE)
               for rid, place in PLACES.items()}
