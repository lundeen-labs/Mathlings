class_name BalanceBoard
extends Board
## Balance: a seesaw with the known side already loaded (its stones drawn, its
## expression written above it). The child puts stones on the empty pan; the beam
## tilts toward the heavier side and levels when both sides are equal — the
## scale's own physics, as on a real balance — with the state also in words.

const W := 780.0
const PIVOT := Vector2(390, 150)
const HALF := 260.0
const DROP := 120.0
const PLATE := Vector2(220, 16)
const STONE := 44.0

var pan: Slot
var beam_angle := 0.0
var _beam_tween: Tween


func shown_side() -> String:
	return "left" if activity.missing == "right" else "right"


func pan_x(side: String) -> float:
	return PIVOT.x - HALF if side == "left" else PIVOT.x + HALF


func build() -> void:
	var px := pan_x(activity.missing)
	var plate_y := PIVOT.y + DROP
	pan = _make_slot(Slot.Style.PAN, Vector2(PLATE.x, 150), 20, ["weight"], "your side of the seesaw")
	add_slot(pan, Vector2(px - PLATE.x / 2.0, plate_y - 150))
	var tray_top := plate_y + 120
	for i in 12:
		var c := Vector2(W / 2.0 - 5 * 56 / 2.0 - 56 + (i % 6) * 56 + 28, tray_top + (i / 6) * 56)
		add_piece(_make_piece("weight", "stone", Vector2(STONE, STONE), "stone %d" % (i + 1)), c)
	design_size = Vector2(W, tray_top + 56 + 30)
	changed.connect(_update_tilt)
	_update_tilt()


func placed() -> int:
	return pan.occupants.size()


func state() -> String:
	var key := Story.balance_shown_value(activity)
	if placed() == key:
		return "balanced"
	return "needs more" if placed() < key else "too many"


func _update_tilt() -> void:
	var key := Story.balance_shown_value(activity)
	var desc := "the other side has %s; %s" % [Story.balance_shown_label(activity), state()]
	pan.set("accessibility_description", desc)
	if is_inside_tree():
		announce(state())
	var right_heavy := (placed() - key) if activity.missing == "right" else (key - placed())
	var target := 0.0 if right_heavy == 0 else signf(right_heavy) * 0.12
	if _beam_tween != null and _beam_tween.is_valid():
		_beam_tween.kill()
	if not Game.motion_allowed() or not is_inside_tree():
		beam_angle = target
		queue_redraw()
		return
	_beam_tween = create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	_beam_tween.tween_method(_set_beam, beam_angle, target, 0.5)


func _set_beam(v: float) -> void:
	beam_angle = v
	queue_redraw()


func answer():
	return placed()


func _draw() -> void:
	var floor_y := PIVOT.y + DROP + 60
	draw_rect(Rect2(Vector2(30, floor_y), Vector2(W - 60, 10)), Color("#c7b89a"))
	draw_colored_polygon(PackedVector2Array([PIVOT + Vector2(-46, floor_y - PIVOT.y), PIVOT, PIVOT + Vector2(46, floor_y - PIVOT.y)]), Color("#a0703f"))
	draw_set_transform(PIVOT, beam_angle)
	Art.rounded_box(self, Rect2(Vector2(-HALF - 14, -7), Vector2(HALF * 2 + 28, 14)), Art.WOOD, Color("#5c3d1e"), 7, 3)
	draw_set_transform(Vector2.ZERO, 0.0)
	var plate_y := PIVOT.y + DROP
	for side in ["left", "right"]:
		var x := pan_x(side)
		draw_line(Vector2(x, PIVOT.y), Vector2(x, plate_y), Color("#5c3d1e"), 2.0)
		Art.rounded_box(self, Rect2(Vector2(x - PLATE.x / 2.0, plate_y), PLATE), Color("#8a6a3c"), Color("#3d2a12"), 8, 3)
	# the known side's stones, resting on its plate
	var key := Story.balance_shown_value(activity)
	var kx := pan_x(shown_side())
	for i in key:
		var col := i % 5
		var row := i / 5
		var in_row := mini(key - row * 5, 5)
		var cx := kx - (in_row - 1) * 21.0 + col * 42.0
		Art.draw_ellipse(self, Vector2(cx, plate_y - 16 - row * 32), 19, 15, Art.STONE)
	var font := ThemeDB.fallback_font
	var label := Story.balance_shown_label(activity)
	var tw := font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 40).x
	draw_string(font, Vector2(kx - tw / 2.0, PIVOT.y - 40), label, HORIZONTAL_ALIGNMENT_LEFT, -1, 40, Art.INK)
	var st := state()
	var sw := font.get_string_size(st, HORIZONTAL_ALIGNMENT_LEFT, -1, 30).x
	draw_string(font, Vector2(W / 2.0 - sw / 2.0, 40), st, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Art.INK)
