"""Every animal of the 14 lands as data for body.py: plan, colours and features, from the looks written in
scripts/sprites/cast.py (CAST and NATIVES), so the Blender build and the painted sprites describe the same
characters. How each moves and meets the water is scripts/previews/living/motion.json.

Marking layers (see body.py `rel` and chibi_paint): ("spots", colour, scale, size, facing, from, _),
("hdot", colour, offset in head radii from the head centre, radii in head radii, softness),
("bdot", colour, offset in metres from the body centre, radii in metres, softness),
("band", colour, metres along the body from its centre, half width), ("toward", colour, direction, lo, hi, _).
"""

UP = (0.0, 0.3, 1.0)  # the back and top of the head


def spots(col, scale=20.0, size=0.22, lo=-0.2):
    # the Voronoi spot is `size` of a cell across; at the old values it drew 5 mm spots nobody could see, so cells
    # are 1.7x larger and each spot fills about half its cell
    return ("spots", col, scale * 0.6, min(0.6, size * 2.2), UP, lo, 0.5)


def bands(col, at, w=0.03):
    return [("band", col, y, w) for y in at]


SPECS = {
    # ---------------- Wonderlings Jungle ----------------
    "newton": dict(plan="quad", col="#8EC5E8", belly="#C9E4F5", ears=["elephant"], inner_ear="#C8B3E8", snout="trunk", leg=0.18, leg_r=0.085, head=0.38,
                   head_extras=["cap"], feet="#7AA9C9", tail="short"),
    "beaker": dict(plan="upright", col="#E8873A", belly="#F6C9A0", face="#F8D2B0", face_lo=0.45, ears=["round"], inner_ear="#F6C9A0", tail="curl",
                   head_extras=["goggles"], extras=["lab_coat"], snout="muzzle"),
    "rhythm": dict(plan="quad", col="#7ED6A0", belly="#F4EBA0", leg=0.1, leg_r=0.075, head=0.4, head_stretch=(1.2, 0.95, 0.85), eye=0.13, eye_z=0.2,
                   extras=["lily_pad"], mouth_w=0.42, mouth_z=0.3),
    "atlas": dict(plan="upright", col="#7A5BA8", belly="#F0C9A8", face="#F0C9A8", face_lo=0.35, ears=["small"], snout="muzzle", leg=0.12, leg_r=0.09, head=0.36),
    "pixel": dict(plan="quad", col="#1FA58A", belly="#9BE3C6", marks=[spots("#86E0C4", 26, 0.24)], head_extras=["casque"], tail="curl", leg=0.14,
                  head=0.4, eye=0.15, eye_x=0.18, eye_z=0.06, iris="#1B2A4E", iris2="#2E4A7A"),
    "palette": dict(plan="upright", col="#1F9E9A", belly="#F6E04A", wings="bird", wing_col="#18807C", snout="beak", beak_col="#F28A2E", beak_len=0.36,
                    beak_w=1.5, beak_h=1.4, hook=1.6, beak_marks=[spots("#E8406A", 40, 0.18, -1), spots("#4AA8E8", 34, 0.14, -1)], tail="short", leg=0.07),
    "zen": dict(plan="upright", col="#C9A07A", belly="#EAD4B8", face="#F2E2CC", head_marks=[("hdot", "#8A6446", (0.42, -0.85, 0.05), (0.32, 0.2, 0.2)), ("hdot", "#8A6446", (-0.42, -0.85, 0.05), (0.32, 0.2, 0.2))],
                snout="muzzle", leg=0.1),
    "echo": dict(plan="upright", col="#E8453A", belly="#F8C4B8", wings="bird", wing_col="#F2C230", wing_marks=[("toward", "#5AB4E8", (0, 0.6, -0.8), 0.3, 0.7, 0.5)],
                 snout="beak", beak_col="#3B2A22", beak_len=0.16, hook=2.5, beak_h=1.3, head_extras=["crest"], crest_col="#F2C230", tail="long_feathers", tail_col="#5AB4E8", leg=0.07),
    "sage": dict(plan="quad", col="#E8B04A", belly="#FBE6C0", marks=[spots("#5A3A22", 18, 0.2)], head_marks=[spots("#5A3A22", 22, 0.18, 0.2)], ears=["round"], snout="muzzle",
                 nose="#5A3022", tail="long", head_extras=["glasses"]),
    "journey": dict(plan="bug", col="#B79AE8", belly="#D9C8F5", wings="butterfly", wing_col="#F48FA0", wing_col2="#F2D24A",
                    wing_marks=[("spots", "#A98AE0", 14, 0.25, (0, -1, 0), -1.0, 0.5)], head_extras=["antennae"], antenna_col="#6A4A9A", leg=0.06),

    # ---------------- Coral Reef ----------------
    "shelly": dict(plan="bug", col="#F07A4A", belly="#F8B890", extras=["spiral_shell"], shell_col="#F2B9A0", shell_marks=[("toward", "#C8A8E0", (0, 1, 0.3), 0.0, 0.8, 0.4)],
                   claws=True, head_extras=["eyestalks"], leg=0.06, head=0.3),
    "otto": dict(plan="quad", col="#7A4A2E", belly="#EBD2B0", face="#EBD2B0", face_lo=0.4, ears=["small"], snout="muzzle", nose="#2A1A14", tail="long", tail_r=0.07, leg=0.1),
    "clementine": dict(plan="fish", col="#F58A2A", marks=bands("#FFFFFF", (-0.2, 0.05, 0.26), 0.05), fin_col="#F58A2A", fin_marks=[("toward", "#2A1A14", (0, 0, 1), 0.7, 1.0, 0.5)], tail="fin"),
    "inky": dict(plan="octopus", col="#A98AD8", belly="#D2C2F0", marks=[spots("#F2A8C8", 30, 0.16, -1.0)], head=0.4, head_stretch=(1.0, 1.0, 1.15)),

    # ---------------- Sky Isles ----------------
    "bluebell": dict(plan="upright", col="#6AB4F0", belly="#F2A05A", face="#6AB4F0", wings="bird", snout="beak", beak_col="#3B2A22", beak_len=0.12, tail="short", leg=0.06),
    "albert": dict(plan="upright", col="#F8F8F4", belly="#FFFFFF", wings="bird", wing_col="#8C939C", snout="beak", beak_col="#F2B8B0", beak_len=0.26, hook=1.6, tail="short", tail_col="#8C939C", leg=0.08),
    "hummy": dict(plan="upright", col="#3AB87A", belly="#D8F0E0", face="#3AB87A", head_marks=[("hdot", "#E83A6A", (0, -0.6, -0.75), (0.6, 0.5, 0.3))], wings="bird", wing_col="#2E9A64",
                  snout="beak", beak_col="#2A2220", beak_len=0.34, beak_w=0.45, hook=0, tail="short", leg=0.05),
    "gus": dict(plan="upright", col="#9CA3A8", belly="#E8E8E4", head_marks=[("hdot", "#2A2624", (0, 0.1, 0.2), (1.2, 1.2, 0.9)), ("hdot", "#FFFFFF", (0, -0.4, -0.55), (0.75, 0.6, 0.25))],
                wings="bird", wing_col="#7E858A", snout="bill", beak_col="#F28A2E", beak_len=0.16, tail="short", leg=0.09, neck=0.06),

    # ---------------- Sunny Desert ----------------
    "cammie": dict(plan="quad", col="#D9B07A", belly="#F0DAB8", ears=["small"], snout="muzzle", leg=0.22, extras=["hump", "saddle"], tail="short", feet="#B08A5A"),
    "rosie": dict(plan="upright", col="#9A6A44", belly="#F2E2CC", marks=[spots("#F2E2CC", 26, 0.18)], wings="bird", wing_col="#8A5A38", wing_marks=[spots("#F2E2CC", 30, 0.18, -1)],
                  snout="beak", beak_col="#3B2A22", beak_len=0.2, head_extras=["crest"], crest_col="#3A6AB8", tail="long_feathers", tail_col="#5A3A28", leg=0.1),
    "finn": dict(plan="quad", col="#F2DDB8", belly="#FFF6E6", ears=["big"], inner_ear="#F4B8B0", snout="long", nose="#2A1A14", tail="fluffy", tail_up=0.3, tail_marks=[("bdot", "#2A1A14", (0, 0.75, 0.35), (0.12, 0.12, 0.12))]),
    "tilly": dict(plan="quad", col="#8FA05A", belly="#C9D49A", extras=["shell_dome"], shell_col="#B88A44", shell_marks=[spots("#7A5A2A", 12, 0.12, -1)], leg=0.1, leg_r=0.08, head=0.32, tail="short"),

    # ---------------- Snowy Mountains ----------------
    "gracie": dict(plan="quad", col="#F6F4EE", belly="#FFFFFF", ears=["floppy"], snout="muzzle", head_extras=["horns_small"], horn_col="#2A2422", feet="#3B2A22", leg=0.2),
    "marty": dict(plan="upright", col="#C9954A", belly="#F2DDB0", ears=["small"], snout="muzzle", nose="#3B2418", tail="short", leg=0.1),
    "luna": dict(plan="quad", col="#D8DCE0", belly="#F6F7F8", marks=[spots("#6A6F78", 16, 0.2)], head_marks=[spots("#6A6F78", 22, 0.16, 0.3)], ears=["round"], snout="muzzle", nose="#E8A0A8",
                 tail="fluffy", tail_up=0.2, iris="#3A5A6A"),
    "yuki": dict(plan="quad", col="#5A3A28", belly="#7A5238", ears=["small"], snout="muzzle", head_extras=["horns_small", "scarf"], horn_col="#F0E6D0", leg=0.16, leg_r=0.09, tail="short", feet="#3A2418"),

    # ---------------- Sunny Savanna ----------------
    "mo": dict(plan="upright", col="#D9B47A", belly="#F2E2C2", head_marks=[("hdot", "#4A3424", (0.38, -0.8, 0.05), (0.28, 0.2, 0.25)), ("hdot", "#4A3424", (-0.38, -0.8, 0.05), (0.28, 0.2, 0.25))],
               ears=["small"], snout="muzzle", nose="#2A1A14", tail="long_feathers", tail_r=0.04, leg=0.12),
    "gigi": dict(plan="quad", col="#F2C860", belly="#FBEAC0", marks=[spots("#B8743A", 11, 0.32, -1)], head_marks=[spots("#B8743A", 14, 0.26, 0.4)], ears=["pointy"], snout="muzzle",
                 head_extras=["horns_small"], horn_col="#B8743A", ossicone=True, leg=0.22, neck=0.28, tail="short", feet="#5A3A22"),
    "ziggy": dict(plan="quad", col="#FAFAF6", belly="#FFFFFF", marks=bands("#1E1A1A", (-0.3, -0.18, -0.06, 0.06, 0.18, 0.3), 0.03), head_marks=[("hdot", "#1E1A1A", (0, 0, z), (1.4, 1.4, 0.055)) for z in (0.3, 0.5, 0.7, 0.88)],
                  ears=["pointy"], snout="muzzle", nose="#2A2422", head_extras=["spike_mane"], tail="short", feet="#2A2422", leg=0.2),
    "leo": dict(plan="quad", col="#E8B050", belly="#FBE2B0", ears=["round"], snout="muzzle", nose="#7A3A2A", head_extras=["mane"], mane_col="#C9772E", tail="long", tail_marks=[("bdot", "#C9772E", (0, 0.62, 0.1), (0.1, 0.1, 0.1))]),

    # ---------------- Polar Ice ----------------
    "frost": dict(plan="quad", col="#F8FAFC", belly="#FFFFFF", ears=["pointy"], inner_ear="#E8D0D8", snout="long", nose="#2A2422", tail="fluffy", iris="#2A2A3A"),
    "poppy": dict(plan="upright", col="#2A2826", belly="#FFFFFF", face="#FFFFFF", face_lo=0.2, wings="bird", wing_col="#2A2826", snout="beak", beak_col="#F28A2E", beak_len=0.16, beak_h=1.8, beak_w=1.1,
                  beak_marks=[("toward", "#F2D24A", (0, -1, 0), 0.6, 0.95, 0.4)], feet="#F28A2E", tail="short", leg=0.07),
    "bo": dict(plan="upright", col="#F6F4EC", belly="#FFFFFF", ears=["round"], inner_ear="#E8E0D8", snout="muzzle", nose="#2A2422", leg=0.12, leg_r=0.085),
    "bella": dict(plan="fish", body_scale=(0.95, 1.4, 0.88), col="#F2F4F6", belly="#FFFFFF", head=0.34, head_stretch=(1.0, 1.05, 1.2), fin_col="#E8ECF0", dorsal=False, tail="fin", fluke=True, iris="#2A3A4A"),

    # ---------------- Starlit Space ----------------
    "lumi": dict(plan="bug", col="#F6FAF0", belly="#FFFFFF", wings="butterfly", wing_col="#B8F0C8", wing_col2="#C8F5D4", wing_marks=[("bdot", "#F2C860", (0.27, -0.16, 0.3), (0.06, 0.3, 0.06))],
                 head_extras=["antennae"], antenna_col="#E8D8A0"),
    "orbit": dict(plan="upright", col="#9A6A44", belly="#F2E2C8", marks=[spots("#7A4A2E", 30, 0.16, -1)], face="#E8CCA8", face_lo=0.35, ears=["tuft"], wings="bird", wing_col="#8A5A38",
                  snout="beak", beak_col="#E8A040", beak_len=0.08, hook=3, iris="#3A2414", iris2="#E8A830", eye=0.135, tail="short", leg=0.06),
    "nova": dict(plan="upright", col="#A89AC0", belly="#D8CCE8", ears=["big"], inner_ear="#F0B8C8", wings="bat", wing_size=1.8, wing_col="#7E6E98", snout="muzzle", nose="#5A3A4A", leg=0.06, no_arms=True),
    "twinkle": dict(plan="bug", col="#2A2826", belly="#4A4440", face="#3A3430", wings="bug", extras=["glow_tail"], head_extras=["antennae"], antenna_col="#2A2826", iris="#1A1410"),

    # ---------------- Word Waterfall ----------------
    "dash": dict(plan="upright", col="#6E7882", belly="#9AA2AA", face="#7E8892", wings="bird", wing_col="#5E6872", snout="beak", beak_col="#2A2624", beak_len=0.1, tail="short", leg=0.09, feet="#E8C8B8"),
    "kip": dict(plan="upright", col="#5A84B8", belly="#FFFFFF", face="#FFFFFF", face_lo=0.6, marks=[("bdot", "#C8743A", (0, -0.16, 0.06), (0.25, 0.1, 0.05))], wings="bird", wing_col="#4A70A0",
                wing_marks=[spots("#FFFFFF", 40, 0.12, -1)], snout="beak", beak_col="#2A2624", beak_len=0.3, hook=0, head_extras=["crest"], crest_col="#5A84B8", tail="short", leg=0.06),
    "paddle": dict(plan="quad", col="#8A5A38", belly="#C9A07A", snout="bill", beak_col="#7E8488", beak_len=0.14, beak_w=1.15, tail="paddle", tail_col="#7A4A2E", leg=0.08, feet="#6A4A3A"),
    "sal": dict(plan="fish", body_scale=(0.72, 1.45, 0.78), head=0.22, col="#C8CCD2", belly="#F2D4DC", marks=[("toward", "#4E7A5A", (0, 0, 1), 0.3, 0.8, 0.5), ("bdot", "#F29AAA", (0, 0, 0.02), (0.3, 0.35, 0.06), 0.6)], fin_col="#9AA4AC", tail="fin"),
    "ripple": dict(plan="quad", col="#7A5034", belly="#E8D2B8", face="#E8D2B8", face_lo=0.5, ears=["small"], snout="long", nose="#2A1A14", tail="long", tail_r=0.07, leg=0.1),
    "nell": dict(plan="quad", col="#F0603A", belly="#F8A860", marks=[spots("#7A2A1A", 30, 0.14)], head_marks=[spots("#7A2A1A", 34, 0.12, 0.3)], tail="long", tail_r=0.065, leg=0.1, head=0.37,
                 eye=0.125, mouth_w=0.34),

    # ---------------- Alphabet Orchard ----------------
    "bea": dict(plan="bug", col="#F6C830", belly="#F8DC70", marks=bands("#2A2220", (-0.05, 0.05, 0.15), 0.03), wings="bug", head_extras=["antennae"], antenna_col="#2A2220"),
    "nutmeg": dict(plan="upright", col="#C8642A", belly="#F2D2B0", ears=["pointy"], snout="muzzle", nose="#3B2418", tail="fluffy", tail_up=0.45, leg=0.08),
    "inchy": dict(plan="worm", col="#9AD84A", belly="#F2EEC0", head=0.3, no_mouth=False),
    "hazel": dict(plan="quad", col="#8A6040", belly="#F2DDC0", face="#F2DDC0", face_lo=0.45, marks=[spots("#6A4428", 40, 0.2, -0.4)], ears=["round"], snout="muzzle", nose="#2A1A14", leg=0.08, head=0.36),
    "dabble": dict(plan="upright", col="#C8AA88", belly="#E8D8C0", head_marks=[("hdot", "#2E8A5A", (0, 0.1, 0.25), (1.2, 1.2, 0.9)), ("hdot", "#FFFFFF", (0, 0.0, -0.75), (1.2, 1.2, 0.08))],
                   wings="bird", wing_col="#A88A6A", wing_marks=[("bdot", "#4A6AC8", (0.24, 0.1, 0.0), (0.06, 0.08, 0.04))], snout="bill", beak_col="#F28A2E", beak_len=0.14, feet="#F28A2E", tail="short", leg=0.06),

    # ---------------- Storybook Town ----------------
    "penny": dict(plan="upright", col="#9AA0AC", belly="#C8CCD4", head_marks=[("hdot", "#5AA87A", (0, 0.2, -0.85), (1.2, 1.2, 0.35))], wings="bird", wing_col="#868C98", snout="beak", beak_col="#3B3436", beak_len=0.1, feet="#E8908A", tail="short", leg=0.07),
    "roxie": dict(plan="quad", col="#8C8C90", belly="#D8D8D8", head_marks=[("hdot", "#2A2624", (0, -0.85, 0.08), (0.8, 0.3, 0.22))], face="#E8E8E4", ears=["pointy"], snout="muzzle", nose="#2A2422",
                  tail="fluffy", tail_up=0.15, tail_marks=bands("#2A2624", (0.25, 0.4, 0.55), 0.035)),
    "millie": dict(plan="upright", col="#D8A85A", belly="#F6E2C0", ears=["round"], inner_ear="#F4B8B0", snout="muzzle", nose="#E88A8A", eye=0.14, tail="fluffy", tail_up=0.35, leg=0.06),
    "ollie": dict(plan="quad", col="#9C9A9E", belly="#D8D6DA", face="#F6F4F2", face_lo=0.2, ears=["round"], inner_ear="#2A2624", snout="long", nose="#F29AAA", tail="long", tail_col="#F2D6D8"),
    "mimi": dict(plan="upright", col="#9CA0A6", belly="#E8E8E8", wings="bird", wing_col="#6E7278", wing_marks=[("bdot", "#FFFFFF", (0.24, 0.12, -0.02), (0.06, 0.06, 0.08))], snout="beak", beak_col="#2A2624", beak_len=0.12, tail="long_feathers", tail_col="#6E7278", leg=0.08),

    # ---------------- Discovery Grove ----------------
    # a smaller head so the red spotted shell shows behind it (at the default 0.36 the black head hid it), white cheek patches as on a real ladybug
    "dottie": dict(plan="bug", col="#2A2624", belly="#3A3432", face="#2A2624", head=0.25, head_marks=[("hdot", "#F6F2EA", (0.55, -0.6, 0.35), (0.3, 0.25, 0.25)), ("hdot", "#F6F2EA", (-0.55, -0.6, 0.35), (0.3, 0.25, 0.25))],
                   extras=["shell_dome"], shell_col="#E8302A", shell_marks=[spots("#1E1A1A", 14, 0.25, -1)], head_extras=["antennae"], wings="bug", antenna_col="#2A2624"),
    "clover": dict(plan="quad", col="#A88A6E", belly="#F2E6D8", ears=["long"], inner_ear="#F4B8C0", snout="muzzle", nose="#F29AAA", tail="puff", leg=0.12),
    "chip": dict(plan="upright", col="#C8844A", belly="#F6E2C8", marks=bands("#4A2E1E", (0.12,), 0.02) + [("bdot", "#4A2E1E", (0.0, 0.18, 0.1), (0.03, 0.2, 0.3))], head_marks=[("hdot", "#F6E2C8", (0.45, -0.7, -0.4), (0.3, 0.25, 0.25)), ("hdot", "#F6E2C8", (-0.45, -0.7, -0.4), (0.3, 0.25, 0.25))],
                 ears=["round"], snout="muzzle", nose="#3B2418", tail="fluffy", tail_up=0.3, leg=0.07),
    "rory": dict(plan="upright", col="#8A6448", belly="#E8603A", face="#8A6448", face_lo=0.8, wings="bird", wing_col="#7A5438", snout="beak", beak_col="#F2C230", beak_len=0.1, tail="short", leg=0.07),

    # ---------------- Tinker Canyon ----------------
    "bruno": dict(plan="quad", col="#A88460", belly="#E8D8C0", face="#E8D8C0", face_lo=0.6, ears=["small"], snout="muzzle", head_extras=["horns_curl"], horn_col="#E0BA6A", feet="#3B2A22", leg=0.18, tail="short"),
    "sunny": dict(plan="quad", col="#F28A3A", belly="#F8C890", marks=[("bdot", "#2AA8A0", (0, 0.05, 0.05), (0.3, 0.12, 0.3)), ("band", "#1E1A1A", -0.15, 0.025)], head_marks=[spots("#F2E04A", 30, 0.14, 0.2)],
                  tail="long", tail_r=0.05, leg=0.09),
    "ringo": dict(plan="quad", col="#C8A47A", belly="#F2E2CC", face="#F2E2CC", face_lo=0.6, ears=["big"], inner_ear="#F2C8B8", eye=0.14, snout="muzzle", nose="#3B2418", tail="long_feathers", tail_r=0.06,
                  tail_col="#F6F2EA", tail_marks=bands("#2A2624", (0.4, 0.5, 0.6, 0.7), 0.03), leg=0.12),
    "tucker": dict(plan="upright", col="#2A2826", belly="#F6F2EA", face="#F6F2EA", face_lo=0.6, head_marks=[("hdot", "#D82A2A", (0, 0.2, 0.75), (0.85, 0.9, 0.45))], wings="bird", wing_col="#2A2826",
                   snout="beak", beak_col="#4A4440", beak_len=0.2, hook=0, tail="short", leg=0.07),
    "patch": dict(plan="upright", col="#A8A4A0", belly="#E8E4E0", ears=["round"], inner_ear="#F2C0C8", eye=0.135, snout="muzzle", nose="#E88A8A", tail="long", leg=0.07),

    # ---------------- Rainy Wetlands ----------------
    "hattie": dict(plan="upright", col="#7E98B0", belly="#C8D4E0", head_marks=[("hdot", "#2A3440", (0, 0.2, 0.55), (1.2, 1.2, 0.2))], wings="bird", wing_col="#6A84A0", snout="beak", beak_col="#E8B030", beak_len=0.34, hook=0,
                   leg=0.26, leg_r=0.035, neck=0.14, tail="short", feet="#C8A040"),
    "moss": dict(plan="quad", col="#4E7A4A", belly="#E8D888", head_marks=[("hdot", "#F2D24A", (0.5, -0.5, -0.1), (0.1, 0.6, 0.08)), ("hdot", "#E8503A", (0.5, -0.4, -0.35), (0.1, 0.5, 0.06))],
                 extras=["shell_dome"], shell_col="#2E4A2E", shell_marks=[("toward", "#C84A2A", (0, 0, -1), 0.4, 0.6, 0.5)], leg=0.09, head=0.32, tail="short"),
    "zip": dict(plan="bug", col="#2AB8C0", belly="#7AD8E0", wings="dragonfly", extras=["dragon_tail"], eye=0.15, eye_x=0.18, head=0.3),
    "benny": dict(plan="quad", col="#8A5A34", belly="#C8A07A", face="#C8A07A", face_lo=0.6, ears=["small"], snout="muzzle", nose="#2A1A14", head_extras=["bill_teeth"], tail="paddle", tail_col="#4A3428",
                  tail_marks=[spots("#3A2418", 40, 0.15, -1)], leg=0.1),
}

# The order the lands are built in (GPU brief §4.4), each land's animals host first.
LANDS = {
    "waterfall": ["nell", "dash", "kip", "paddle", "sal", "ripple"],
    "jungle": ["pixel", "newton", "beaker", "rhythm", "atlas", "sage", "palette", "zen", "echo", "journey"],
    "reef": ["shelly", "otto", "clementine", "inky"],
    "sky": ["bluebell", "albert", "hummy", "gus"],
    "desert": ["cammie", "rosie", "finn", "tilly"],
    "mountains": ["gracie", "marty", "luna", "yuki"],
    "savanna": ["mo", "gigi", "ziggy", "leo"],
    "polar": ["frost", "poppy", "bo", "bella"],
    "space": ["lumi", "orbit", "nova", "twinkle"],
    "orchard": ["bea", "nutmeg", "inchy", "hazel", "dabble"],
    "town": ["penny", "roxie", "millie", "ollie", "mimi"],
    "grove": ["dottie", "clover", "chip", "rory"],
    "canyon": ["bruno", "sunny", "ringo", "tucker", "patch"],
    "wetlands": ["hattie", "moss", "zip", "benny"],
}
assert sorted(SPECS) == sorted(a for v in LANDS.values() for a in v), "every animal has a spec and a land"
