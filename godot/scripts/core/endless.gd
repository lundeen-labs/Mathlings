class_name Endless
extends RefCounted
## Endless levels — the Godot twin of the web build's content/endless.ts and
## mastery/ladder.ts. Once a region's curriculum is mastered, play never ends:
## each activity kind generates fresh problems at a difficulty TIER chosen by a
## Kaernbach weighted up-down staircase (+0.25 per first-try success, −1 per miss,
## so the child settles at p = 1 / (1 + 0.25) = 0.8 success — the centre of the
## [0.75, 0.85] band). Levels are a separate, monotone counter (one level per 5
## finished items) so visible progress never goes backwards; every 5th level is a
## challenge level (+1 tier) and the first item of an ordinary level a warm-up (−1).
##
## Tier tables are descriptor arrays: tier t reads row min(t, rows − 1), so the
## difficulty climbs through the table and then saturates at what each board can
## physically show (balance keys stay ≤ 10 so stones never crowd the beam, and a
## compare pile fits ~12 berries, so the compare ceiling is lower than the web's 20).

const PREFIX := "endless:"
const HIT_STEP := 0.25
const MISS_STEP := 1.0
const ROUND_SIZE := 5
const CHALLENGE_EVERY := 5
const RECENT_WINDOW := 6
const DRAWS_PER_TIER := 8
const TIER_CLIMB := 6
## Two-digit facts (2.NBT.B.5) start at this fact tier; gated on place value.
const FACT_TWO_DIGIT_TIER := 5

const KINDS := ["ten_frame_build", "make_ten", "number_line_jump", "compare_quantity",
	"fact_recall", "base_ten_compose", "balance_equation"]

const START_TIER := {
	"ten_frame_build": 3, "make_ten": 2, "number_line_jump": 2, "compare_quantity": 2,
	"fact_recall": 3, "base_ten_compose": 2, "balance_equation": 2,
}

const TEN_FRAME_TIERS := [[1, 5], [3, 8], [6, 10], [8, 14], [11, 17], [13, 20]]
const MAKE_TEN_TIERS := [[5, 9, 1], [8, 2, 5, 9, 1], [7, 3, 8, 2], [6, 4, 7, 3], [6, 4, 7, 3, 8, 2, 9, 1, 5]]
## [start_min, start_max, jump_min, jump_max, back_probability, ceiling]
const NUMBER_LINE_TIERS := [
	[0, 0, 1, 5, 0.0, 10], [1, 5, 1, 5, 0.0, 10], [3, 10, 1, 5, 0.5, 10],
	[0, 15, 2, 7, 0.5, 15], [0, 20, 3, 10, 0.5, 20],
]
## [min, max, gaps]
const COMPARE_TIERS := [[1, 5, [3, 4]], [1, 10, [2, 3]], [1, 10, [0, 1, 2]], [4, 12, [0, 1, 2]], [6, 12, [0, 1]]]
## [min, max, mode] — mode: "" any, "decades", "ones_heavy"
const BASE_TEN_TIERS := [[11, 19, ""], [20, 90, "decades"], [20, 59, ""], [11, 99, ""], [21, 99, "ones_heavy"]]
## [max_part, max_total, ops, forms]
const BALANCE_TIERS := [
	[3, 6, ["+"], ["sum_first"]], [5, 10, ["+"], ["sum_first", "equals_first"]],
	[9, 10, ["+"], ["sum_first", "equals_first"]], [9, 10, ["+", "-"], ["sum_first", "equals_first"]],
	[9, 10, ["-", "-", "+"], ["equals_first", "equals_first", "sum_first"]],
]
## Matches the web build: a third row of stones would crowd the beam.
const BALANCE_MAX_KEY := 10
const FACT_TIERS := 9


static func _row(table: Array, tier: int):
	return table[clampi(tier, 0, table.size() - 1)]


static func _int(rng: RandomNumberGenerator, lo: int, hi: int) -> int:
	return lo if hi <= lo else rng.randi_range(lo, hi)


static func _pick(rng: RandomNumberGenerator, xs: Array):
	return xs[rng.randi_range(0, xs.size() - 1)]


## Highest tier this learner may reach for a kind: the last distinct table row
## (a higher rating would only slow the climb back down), and two-digit facts
## wait for place value.
static func tier_cap(kind: String, mastery: Dictionary) -> int:
	var rows := {
		"ten_frame_build": TEN_FRAME_TIERS.size(), "make_ten": MAKE_TEN_TIERS.size(),
		"number_line_jump": NUMBER_LINE_TIERS.size(), "compare_quantity": COMPARE_TIERS.size(),
		"fact_recall": FACT_TIERS, "base_ten_compose": BASE_TEN_TIERS.size(),
		"balance_equation": BALANCE_TIERS.size(),
	}
	var cap: int = int(rows.get(kind, 1)) - 1
	if kind == "fact_recall" and not Skills.mastered_set(mastery).has("place_value.two_digit"):
		return mini(cap, FACT_TWO_DIGIT_TIER - 1)
	return cap


## One staircase step on the continuous rating (floor 0, ceiling inside the cap tier).
static func update_rating(rating: float, correct: bool, cap: int = 1 << 30) -> float:
	var r := rating + HIT_STEP if correct else rating - MISS_STEP
	return clampf(r, 0.0, float(cap) + 1.0 - 1e-6)


static func tier_of(rating: float) -> int:
	return maxi(0, int(floor(rating + 1e-9)))


## {level, in_level, challenge} for a count of finished items — level never decreases.
static func level_info(done: int) -> Dictionary:
	var level := 1 + int(maxi(0, done) / ROUND_SIZE)
	return {"level": level, "in_level": maxi(0, done) % ROUND_SIZE, "challenge": level % CHALLENGE_EVERY == 0}


static func pacing_offset(done: int) -> int:
	var info := level_info(done)
	if info.challenge:
		return 1
	return -1 if info.in_level == 0 else 0


static func is_endless(id: String) -> bool:
	return id.begins_with(PREFIX)


## {kind, tier, signature} for an endless id, or {} for curriculum ids.
static func parse_id(id: String) -> Dictionary:
	if not is_endless(id):
		return {}
	var parts := id.substr(PREFIX.length()).split(":", true, 2)
	if parts.size() != 3 or not (parts[0] in KINDS) or not parts[1].begins_with("t"):
		return {}
	return {"kind": parts[0], "tier": int(parts[1].substr(1)), "signature": parts[2]}


static func make_id(kind: String, tier: int, signature: String) -> String:
	return "%s%s:t%d:%s" % [PREFIX, kind, maxi(0, tier), signature]


## One problem of `kind` at `tier`: {fields..., signature}. Always board-valid.
static func _draw(kind: String, tier: int, rng: RandomNumberGenerator) -> Dictionary:
	match kind:
		"ten_frame_build":
			var tf: Array = _row(TEN_FRAME_TIERS, tier)
			var target := _int(rng, tf[0], tf[1])
			var skill := "number_sense.count" if target <= 5 else ("number_sense.cardinality" if target <= 10 else "place_value.teen")
			return {"type": kind, "target": target, "frames": 2 if target > 10 else 1, "skills": [skill], "signature": str(target)}
		"make_ten":
			var addend: int = _pick(rng, _row(MAKE_TEN_TIERS, tier))
			return {"type": kind, "addend": addend, "skills": ["fluency.make_ten"], "signature": str(addend)}
		"number_line_jump":
			var nl: Array = _row(NUMBER_LINE_TIERS, tier)
			var back := rng.randf() < float(nl[4])
			var start: int
			var jump: int
			if back:
				start = _int(rng, maxi(nl[0], nl[2]), mini(nl[1], nl[5]))
				jump = _int(rng, nl[2], mini(nl[3], start))
			else:
				start = _int(rng, nl[0], mini(nl[1], nl[5] - nl[2]))
				jump = _int(rng, nl[2], mini(nl[3], nl[5] - start))
			var t := start - jump if back else start + jump
			return {"type": kind, "start": start, "target": t, "skills": ["number_sense.count"],
				"signature": "%d%s%d" % [start, "-" if back else "+", jump]}
		"compare_quantity":
			var cq: Array = _row(COMPARE_TIERS, tier)
			var gap: int = _pick(rng, cq[2])
			var lo := _int(rng, cq[0], maxi(cq[0], cq[1] - gap))
			var hi := lo + gap
			var flip := rng.randf() < 0.5
			var a := hi if flip else lo
			var b := lo if flip else hi
			return {"type": kind, "a": a, "b": b, "skills": ["number_sense.compare"], "signature": "%dv%d" % [a, b]}
		"fact_recall":
			var ft := clampi(tier, 0, FACT_TIERS - 1)
			var f := _fact(ft, rng)
			var skills := ["fluency.add_within_20", "place_value.two_digit"] if ft >= FACT_TWO_DIGIT_TIER else ["fluency.add_within_20"]
			return {"type": kind, "a": f[0], "op": f[1], "b": f[2], "skills": skills,
				"signature": "%d%s%d" % [f[0], f[1], f[2]]}
		"base_ten_compose":
			var bt: Array = _row(BASE_TEN_TIERS, tier)
			var value: int
			if bt[2] == "decades":
				value = _int(rng, int(bt[0]) / 10, int(bt[1]) / 10) * 10
			elif bt[2] == "ones_heavy":
				value = _int(rng, int(bt[0]) / 10, int(bt[1]) / 10) * 10 + _int(rng, 6, 9)
			else:
				value = _int(rng, bt[0], bt[1])
			return {"type": kind, "value": value, "skills": ["place_value.teen" if value <= 19 else "place_value.two_digit"],
				"signature": str(value)}
		_:
			var bl: Array = _row(BALANCE_TIERS, tier)
			var op: String = _pick(rng, bl[2])
			var form: String = _pick(rng, bl[3])
			var x: int
			var y: int
			if op == "+":
				x = _int(rng, 1, mini(bl[0], bl[1] - 1))
				y = _int(rng, 1, mini(bl[0], bl[1] - x))
			else:
				x = _int(rng, 3, mini(int(bl[0]) + 4, int(bl[1]) + 1))
				y = _int(rng, 1, x - 1)
			var key := x + y if op == "+" else x - y
			var expr := {"a": x, "op": op, "b": y}
			var item := {"type": "balance_equation", "skills": ["equality.relation"],
				"signature": "%s%d%s%d" % ["" if form == "sum_first" else "=", x, op, y]}
			if form == "sum_first":
				item.left = expr
				item.right = key
				item.missing = "right"
			else:
				item.left = key
				item.right = expr
				item.missing = "left"
			return item


static func _fact(t: int, rng: RandomNumberGenerator) -> Array:
	match t:
		0:
			var a0 := _int(rng, 0, 5)
			return [a0, "+", _int(rng, 0, 5 - a0)]
		1:
			var a1 := _int(rng, 0, 10)
			return [a1, "+", _int(rng, 0, 10 - a1)]
		2:
			var a2 := _int(rng, 2, 10)
			return [a2, "-", _int(rng, 1, a2)]
		3:
			var a3 := _int(rng, 2, 9)
			return [a3, "+", _int(rng, maxi(2, 11 - a3), 9)]
		4:
			var a4 := _int(rng, 11, 18)
			return [a4, "-", _int(rng, a4 - 9, 9)]
		5:
			var tens := _int(rng, 2, 8) * 10
			var ones := _int(rng, 0, 8)
			if rng.randf() < 0.5:
				return [tens + ones, "+", _int(rng, 1, 9 - ones)]
			var top := tens + _int(rng, 1, 9)
			return [top, "-", _int(rng, 1, top % 10)]
		6:
			if rng.randf() < 0.5:
				var d := _int(rng, 1, 8)
				return [d * 10, "+", _int(rng, 1, 9 - d) * 10]
			var e := _int(rng, 2, 9)
			return [e * 10, "-", _int(rng, 1, e - 1) * 10]
		7:
			if rng.randf() < 0.5:
				var p := _int(rng, 1, 8) * 10 + _int(rng, 2, 9)
				return [p, "+", _int(rng, 10 - p % 10, 9)]
			var q := _int(rng, 2, 9) * 10 + _int(rng, 0, 7)
			return [q, "-", _int(rng, q % 10 + 1, 9)]
		_:
			if rng.randf() < 0.5:
				var u := _int(rng, 11, 78)
				return [u, "+", _int(rng, 11, 99 - u)]
			var v := _int(rng, 31, 99)
			return [v, "-", _int(rng, 11, v - 10)]


## A full endless activity Dictionary. Draws until the signature is outside `avoid`.
static func generate(kind: String, tier: int, rng: RandomNumberGenerator, avoid: Array = []) -> Dictionary:
	var t := maxi(0, tier)
	var d := _draw(kind, t, rng)
	for i in 31:
		if not (d.signature in avoid):
			break
		d = _draw(kind, t, rng)
	d.id = make_id(kind, t, d.signature)
	d.erase("signature")
	return d


## Activity kinds a region plays (the types of its curriculum items), canonical order.
static func region_kinds(region_id: String) -> Array:
	var skills: Array = Skills.region(region_id).get("skills", [])
	var present := {}
	for it in Content.all_items():
		for s in it.skills:
			if s in skills:
				present[it.type] = true
				break
	return KINDS.filter(func(k): return present.has(k))


## The next endless activity for a region, or {} if nothing there is unlocked.
## `ladders` = kind -> rating; `recent` = recent activity ids (no-repeat window);
## `done` = items finished in the region (drives pacing).
static func pick(region_id: String, mastery: Dictionary, ladders: Dictionary, recent: Array,
		rng: RandomNumberGenerator, bypass := false, done := 0) -> Dictionary:
	var region_skills: Array = Skills.region(region_id).get("skills", [])
	var mastered := Skills.mastered_set(mastery)
	var kinds := region_kinds(region_id)
	# Least-recently-served kind first: rotate so the region's activities take turns.
	var last_seen := {}
	for i in recent.size():
		var p := parse_id(recent[i])
		if not p.is_empty():
			last_seen[p.kind] = i
	var order := kinds.duplicate()
	order.sort_custom(func(x, y): return int(last_seen.get(x, -1)) < int(last_seen.get(y, -1)))
	var avoid := []
	for id in recent:
		var p2 := parse_id(id)
		if not p2.is_empty():
			avoid.append(p2.signature)
	var last_id: String = recent.back() if not recent.is_empty() else ""
	for kind in order:
		var cap := tier_cap(kind, mastery)
		var rating: float = ladders.get(kind, float(START_TIER[kind]))
		var top := clampi(tier_of(rating) + pacing_offset(done), 0, cap)
		var tiers := []
		for t in range(top, -1, -1):
			tiers.append(t)
		for t in range(top + 1, mini(cap, top + TIER_CLIMB) + 1):
			tiers.append(t)
		for t in tiers:
			for _d in DRAWS_PER_TIER:
				var item := generate(kind, t, rng, avoid)
				if item.id == last_id:
					continue
				# In the region when it exercises one of the region's skills (the
				# curriculum filter's rule), and playable when every skill is unlocked.
				var ok := false
				for s in item.skills:
					if s in region_skills:
						ok = true
				for s in item.skills:
					if not bypass and not Skills.is_unlocked(s, mastered):
						ok = false
				if ok:
					return item
	return {}
