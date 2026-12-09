"""The extended sprite library: extra emotion, gesture and action sequences for every animal.

Each extra is a VARIANT of a core state the app already plays (`cast.sequences`, `SEQUENCE_FRAMES` in
game/characters/sprites.ts): a welcome can be a big wave, a bow or a hop hello; a first-try win can be a
dance, a jump or a cheer. The app rotates through the variants an animal has shipped (in a fixed order,
never at random) and falls back to the core sequence when it has none, so an animal mid-way through
painting still plays. The catalogue lives only here: `pack.py extras <id>` writes the per-animal manifest
`public/sprites/<id>/extras.json` (name, which core state it varies, frame count) that the app reads.

Wording follows the frame-prompt rules in `cast.frame_prompt` and the gamedev-sprite-pipeline skill:
concrete actions, no metaphors, no "frame N of M" counters, nothing that needs a particular body (arms,
hands): moves that depend on the body (wave, point, think, nod) come from the animal's own GESTURE entry.
Every phrase keeps the child-app rules: process praise, calm, kind, nothing scary or sad for long.
"""

import cast  # GESTURE (each animal's own moves); frame_prompt builds the full prompt from a phrase

# name -> (the core state it varies, its frame phrases). Placeholders in braces are filled from GESTURE[a]:
# {wave} {point} {think} {nod} {cheer} {big} {habit} {demo}. Frame counts follow the core state's (gesture 4,
# welcome 6, demonstrate 6, celebrate1 4, celebrate2 6, celebrate3 8, encourage 4, hint 6, support 8,
# attention 4), so a variant fills the same time on screen as the state it stands in for.
EXTRAS: dict[str, tuple[str, list[str]]] = {
    # ---- idle personality gestures (play every 9 s while idle) ----
    "look_around": ("gesture", ["looking curiously to one side with a little smile", "looking straight at the viewer, curious",  # glance one way, then back
                                "looking curiously to the other side", "back to looking at the viewer with a happy smile"]),  # the other way, home
    "stretch": ("gesture", ["beginning a big cozy stretch, body reaching up tall", "stretched up tall at the top of a big cozy stretch, eyes happily squeezed",  # up
                            "relaxing down from the stretch, content", "back in the resting pose, refreshed and smiling"]),  # down, rest
    "yawn": ("gesture", ["beginning a small sleepy yawn, eyes half closed", "in the middle of a small cute yawn, mouth open in a round yawn",  # yawn opens
                         "finishing the yawn with a sleepy content smile", "awake again and smiling at the viewer"]),  # and closes
    "giggle": ("gesture", ["starting to giggle, eyes squeezed happily", "giggling with a big open laugh, body bouncing a little",  # laugh builds
                           "still giggling, cheeks extra rosy", "settling back with a happy smile"]),  # and settles
    "wiggle": ("gesture", ["doing a happy little wiggle leaning to one side", "wiggling happily, leaning to the other side",  # side to side
                           "wiggling back the first way with a big smile", "back to standing still, smiling"]),  # and still
    "peekaboo": ("gesture", ["playing peekaboo, both eyes squeezed shut with a playful grin", "peeking open one eye with a cheeky smile",  # hide, peek
                             "both eyes popping open wide in a happy peekaboo surprise", "back to smiling at the viewer"]),  # surprise, home
    "ponder": ("gesture", ["{think}", "still {think}, eyes looking up", "getting a happy idea, eyes wide and bright", "smiling at the viewer with the idea"]),  # think, idea
    # ---- welcome (an area opens) ----
    "big_wave": ("welcome", ["noticing the viewer with a happy look", "beginning {wave}", "{wave}, big and friendly",  # notice, wave
                             "{wave} again, beaming", "finishing the wave with a big smile", "back to the attentive pose, smiling at the viewer"]),  # again, rest
    "bow": ("welcome", ["noticing the viewer with a polite smile", "beginning a small polite bow", "bowing politely to the viewer",  # notice, bow
                        "rising from the bow, smiling warmly", "giving a friendly little nod", "back to the attentive pose, smiling"]),  # rise, nod
    "hop_hello": ("welcome", ["crouching a little, excited to say hello", "hopping up off the ground in a happy hello", "at the top of a happy little hop",  # hop
                              "landing softly with a big smile", "{wave}, happy to see the viewer", "back to the attentive pose, smiling"]),  # land, wave
    # ---- demonstrate (the first item of a session) ----
    "count_along": ("demonstrate", ["looking down at an activity in front of it, ready to count", "nodding once as it counts, mouth open saying a number",  # one
                                    "nodding again as it counts, eyes bright", "nodding a third time as it counts", "{point}, inviting the viewer to count too",  # two, three
                                    "back to the attentive pose, ready"]),  # ready
    "show_idea": ("demonstrate", ["looking down at an activity in front of it", "{think}", "getting an idea, eyes wide and bright",  # look, think
                                  "{point}, showing the idea", "nodding at the viewer encouragingly", "back to the attentive pose, ready"]),  # show, ready
    "watch_closely": ("demonstrate", ["leaning in to look closely at something in front of it, very curious", "eyes wide, watching very closely",  # lean in
                                      "looking up at the viewer with an excited little smile", "leaning in again to look closely",  # look up, again
                                      "{nod}", "back to the attentive pose, ready"]),  # nod, ready
    # ---- celebrate1 (right after a hint) ----
    "happy_bounce": ("celebrate1", ["smiling brightly", "a small happy bounce up off the ground", "landing from the bounce, grinning", "settling back happily"]),  # bounce
    "proud_nod": ("celebrate1", ["smiling proudly at the viewer", "{nod}, proud of the viewer's hard work", "{nod} again with a warm grin", "settling back happily"]),  # nods
    "delight": ("celebrate1", ["eyes wide with delight", "a big delighted grin, cheeks extra rosy", "a happy little shimmy", "settling back happily"]),  # delight
    # ---- celebrate2 (right on the first try) ----
    "dance": ("celebrate2", ["starting a happy little dance, leaning to one side", "dancing, leaning to the other side with a big grin",  # dance
                             "dancing, bouncing up in the middle", "dancing, leaning back the first way", "dancing, eyes happily squeezed",  # keeps dancing
                             "finishing the dance with a big smile"]),  # finish
    "jump": ("celebrate2", ["crouching down with excitement", "jumping up high with joy", "at the top of a joyful jump",  # up
                            "coming down from the jump, grinning", "landing softly with a happy bounce", "settling back happily"]),  # down
    "cheer_wave": ("celebrate2", ["{cheer}", "still {cheer}, beaming", "{wave}, celebrating", "{wave} again, delighted", "{nod}", "settling back happily"]),  # cheer
    "wiggle_cheer": ("celebrate2", ["a big happy wiggle with eyes squeezed shut", "wiggling the other way, laughing", "{cheer}",  # wiggle, cheer
                                    "still {cheer}", "a small happy bounce", "settling back happily"]),  # bounce
    # ---- celebrate3 (a skill mastered, with confetti) ----
    "party": ("celebrate3", ["gasping with delight, eyes wide", "{big}", "still {big}, overjoyed", "jumping up high with joy",  # gasp, big move
                             "at the top of a huge joyful jump", "landing with a big happy bounce", "{cheer}", "settling back, smiling proudly"]),  # jump, cheer
    "victory_dance": ("celebrate3", ["starting a big happy dance, leaning to one side", "dancing, leaning to the other side", "dancing, bouncing up",  # dance
                                     "dancing, eyes squeezed happily", "dancing and laughing", "{cheer}", "a final happy bounce", "settling back, smiling proudly"]),  # cheer
    "double_jump": ("celebrate3", ["crouching down, bursting with excitement", "a first big jump up", "landing from the first jump",  # first jump
                                   "a second even bigger jump up, overjoyed", "landing with a laugh", "{big}", "{nod}", "settling back, smiling proudly"]),  # second
    # ---- encourage (first miss) ----
    "kind_nod": ("encourage", ["a warm kind smile at the viewer", "{nod}, kindly", "leaning in a little with a gentle encouraging smile", "back to the attentive pose, smiling"]),  # nod
    "try_again": ("encourage", ["leaning in with a gentle smile", "{point}, kindly inviting another try", "a small encouraging bounce", "back to the attentive pose, smiling"]),  # invite
    # ---- hint (second miss) ----
    "think_together": ("hint", ["{think}", "still {think}, looking at the activity", "eyes wide and bright with a gentle idea",  # think
                                "{point}, showing where to look", "nodding encouragingly", "back to the attentive pose"]),  # show
    "look_here": ("hint", ["looking down at the activity", "{point}, showing where to look", "leaning in to look together with the viewer",  # look
                           "smiling at the viewer, eyebrows raised kindly", "{nod}", "back to the attentive pose"]),  # nod
    "whisper_tip": ("hint", ["leaning toward the viewer as if sharing a little secret", "smiling as if whispering a helpful tip",  # lean, whisper
                             "eyes bright and kind", "{point}, gently", "{nod}", "back to the attentive pose"]),  # point, nod
    # ---- support (third miss or later) ----
    "breathe_together": ("support", ["taking a slow calm breath in, eyes gently closed, peaceful smile", "at the top of a slow calm breath",  # in
                                     "slowly breathing out, peaceful", "eyes opening, calm and kind", "smiling softly at the viewer",  # out
                                     "{nod}, gently", "a small calm sway", "back to the attentive pose, smiling kindly"]),  # calm
    "cozy_hug": ("support", ["a cozy warm hug pose, eyes closed happily", "rocking gently in the cozy hug", "still in the cozy hug, peaceful smile",  # hug
                             "opening its eyes, warm and kind", "{nod}, gently", "leaning in with a kind smile", "{point}, kindly",  # open, point
                             "back to the attentive pose, smiling kindly"]),  # rest
    "sit_together": ("support", ["sitting down calmly with a kind smile", "sitting calmly, looking at the activity", "{think}",  # sit, think
                                 "getting a gentle idea, eyes bright", "{point}, kindly", "{nod}", "standing back up, smiling",  # idea
                                 "back to the attentive pose, smiling kindly"]),  # rest
    # ---- attention (30 s without a touch) ----
    "peek_in": ("attention", ["leaning in with a curious playful look", "peeking at the viewer with a big friendly smile", "{wave}", "back to the attentive pose, smiling"]),  # peek
    "hello_bounce": ("attention", ["a small bouncy hop to catch the viewer's eye", "{wave}, playful", "a friendly tilt of the head", "back to the attentive pose, smiling"]),  # bounce
}


def extra_sequences(a: str) -> dict[str, list[str]]:
    """Every extra sequence for animal `a` with its placeholders filled from the animal's own GESTURE moves.
    Input: an animal id in cast.GESTURE. Returns {sequence name: [frame phrase, ...]}; changes nothing."""
    g = cast.GESTURE[a]  # the animal's wave, point, think, nod, cheer, big, habit and demo
    return {name: [p.format(**g) for p in phrases] for name, (_core, phrases) in EXTRAS.items()}  # fill each phrase


def catalogue() -> list[dict]:
    """The manifest rows for every extra: name, the core state it varies ("of") and its frame count.
    Returns a list in catalogue order (the app rotates variants in this order); changes nothing."""
    return [{"name": n, "of": core, "frames": len(ph)} for n, (core, ph) in EXTRAS.items()]  # one row per extra
