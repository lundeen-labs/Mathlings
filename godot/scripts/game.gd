extends Node
## Autoload "Game": the learner's state and settings, saved locally only
## (user://, no accounts, nothing leaves the device — COPPA-clean, like the web
## build's IndexedDB), plus the single motion gate every animation asks.

const SAVE_PATH := "user://mathlings_save.json"
const SAVE_VERSION := 2

signal settings_changed

## skill -> P(known)
var mastery: Dictionary = {}
## Ids of Mathlings earned (one per mastered skill — deterministic, never random).
var earned: Array = []
var reduced_motion := false
var calm_mode := false
var bypass_locks := false
## Ids of the most recent activities (for the no-repeat rule).
var recent: Array = []
## Endless ladders: activity kind -> continuous difficulty rating (Endless.update_rating).
var ladders: Dictionary = {}
## Items finished per region — the monotone level counter (Endless.level_info).
var region_done: Dictionary = {}
var rng := RandomNumberGenerator.new()
## Tests set this so they never touch the real save file.
var persist := true


func _ready() -> void:
	rng.randomize()
	load_game()


## Animation is allowed unless the child (or the OS) asked for less motion.
func motion_allowed() -> bool:
	return not (reduced_motion or calm_mode or os_reduce_motion())


## Celebration extras (confetti, dancing) are also off in calm mode.
func celebration_allowed() -> bool:
	return motion_allowed()


func os_reduce_motion() -> bool:
	if OS.has_feature("web"):
		if Engine.has_singleton("JavaScriptBridge"):
			return bool(JavaScriptBridge.eval("window.matchMedia('(prefers-reduced-motion: reduce)').matches", true))
		return false
	if DisplayServer.has_method("accessibility_should_reduce_animation"):
		return DisplayServer.call("accessibility_should_reduce_animation") == 1
	return false


func set_setting(key: String, value: bool) -> void:
	set(key, value)
	save_game()
	settings_changed.emit()


## Record a finished activity; returns the skills that just became mastered.
## `region_id` advances that region's level counter.
func record(activity: Dictionary, first_try: bool, region_id := "") -> Array:
	var newly := Mastery.record(mastery, activity, first_try)
	for s in newly:
		if not (s in earned):
			earned.append(s)
	var parsed := Endless.parse_id(str(activity.get("id", "")))
	if not parsed.is_empty():
		var kind: String = parsed.kind
		var rating: float = ladders.get(kind, float(Endless.START_TIER[kind]))
		ladders[kind] = Endless.update_rating(rating, first_try, Endless.tier_cap(kind, mastery))
	if region_id != "":
		region_done[region_id] = int(region_done.get(region_id, 0)) + 1
	recent.append(activity.id)
	while recent.size() > Mastery.RECENT_WINDOW:
		recent.pop_front()
	save_game()
	return newly


## {level, in_level, challenge} for a region (levels never go down).
func level_info(region_id: String) -> Dictionary:
	return Endless.level_info(int(region_done.get(region_id, 0)))


## Curriculum first; once a region is mastered it plays endless levels forever.
func next_activity(region_id: String) -> Dictionary:
	var a := Mastery.select_next(region_id, mastery, recent, rng, bypass_locks)
	if not a.is_empty():
		return a
	return Endless.pick(region_id, mastery, ladders, recent, rng, bypass_locks, int(region_done.get(region_id, 0)))


func save_game() -> void:
	if not persist:
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null:
		push_warning("Mathlings: could not write save (%s)" % FileAccess.get_open_error())
		return
	f.store_string(JSON.stringify({
		"version": SAVE_VERSION, "mastery": mastery, "earned": earned,
		"reduced_motion": reduced_motion, "calm_mode": calm_mode, "bypass_locks": bypass_locks,
		"ladders": ladders, "region_done": region_done,
	}))


func load_game() -> void:
	if not persist or not FileAccess.file_exists(SAVE_PATH):
		return
	var data = JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
	if typeof(data) != TYPE_DICTIONARY:
		return
	var m = data.get("mastery", {})
	if typeof(m) == TYPE_DICTIONARY:
		for k in m.keys():
			if Skills.DAG.has(k):
				mastery[k] = clampf(float(m[k]), 0.0, 1.0)
	var e = data.get("earned", [])
	if typeof(e) == TYPE_ARRAY:
		earned = e.filter(func(x): return Skills.DAG.has(x))
	reduced_motion = bool(data.get("reduced_motion", false))
	calm_mode = bool(data.get("calm_mode", false))
	bypass_locks = bool(data.get("bypass_locks", false))
	# v2 fields (absent in v1 saves → endless ladders start fresh, levels at 1).
	var lad = data.get("ladders", {})
	if typeof(lad) == TYPE_DICTIONARY:
		for k in lad.keys():
			if k in Endless.KINDS:
				ladders[k] = maxf(0.0, float(lad[k]))
	var rd = data.get("region_done", {})
	if typeof(rd) == TYPE_DICTIONARY:
		for k in rd.keys():
			if not Skills.region(k).is_empty():
				region_done[k] = maxi(0, int(rd[k]))


func reset_for_tests() -> void:
	persist = false
	mastery = {}
	earned = []
	recent = []
	ladders = {}
	region_done = {}
	reduced_motion = true
	calm_mode = false
	bypass_locks = false
	rng.seed = 12345
