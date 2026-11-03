class_name CompareBoard
extends Board
## Compare: two piles of berries — no numerals (counting IS the task). Pick the pile
## with more, or "Same". The choice is a big button under each pile; Done commits.

const PILE := Vector2(300, 260)
const BERRY := 46.0

var choice := ""
var buttons: Dictionary = {}


func build() -> void:
	design_size = Vector2(PILE.x * 2 + 220, PILE.y + 120)
	_pile_button("a", Vector2(0, PILE.y + 24), "This pile")
	_pile_button("same", Vector2(PILE.x + 30, PILE.y + 24), "Same")
	_pile_button("b", Vector2(PILE.x + 220, PILE.y + 24), "This pile")


func _pile_button(id: String, pos: Vector2, text: String) -> void:
	var b := Button.new()
	b.text = text
	b.toggle_mode = true
	b.position = pos
	b.size = Vector2(PILE.x if id != "same" else 160, 80)
	b.add_theme_font_size_override("font_size", 30)
	var names := {"a": "left pile, %d berries" % activity.a, "b": "right pile, %d berries" % activity.b, "same": "same amount"}
	b.set("accessibility_name", names[id])
	b.pressed.connect(func(): select(id))
	add_child(b)
	buttons[id] = b


func select(id: String) -> void:
	if not interactive:
		return
	choice = id
	for k in buttons:
		buttons[k].button_pressed = (k == id)
	announce("chose %s" % id)
	changed.emit()


func set_interactive(on: bool) -> void:
	interactive = on
	for k in buttons:
		buttons[k].disabled = not on


func answer():
	return choice


func _draw() -> void:
	for side in ["a", "b"]:
		var x := 0.0 if side == "a" else PILE.x + 220
		var r := Rect2(Vector2(x, 0), PILE)
		Art.rounded_box(self, r, Color("#fbf4e4"), Color("#a08a5c"), 18, 3)
		var n: int = activity[side]
		# a loose, non-grid pile so the child has to count, not read a pattern
		var rng := RandomNumberGenerator.new()
		rng.seed = hash(activity.id + side)
		var placed_pts: Array = []
		for i in n:
			var p := Vector2.ZERO
			for _try in 40:
				p = r.position + Vector2(rng.randf_range(BERRY, PILE.x - BERRY), rng.randf_range(BERRY, PILE.y - BERRY))
				var ok := true
				for q in placed_pts:
					if p.distance_to(q) < BERRY * 1.1:
						ok = false
						break
				if ok:
					break
			placed_pts.append(p)
			draw_set_transform(p - Vector2(BERRY, BERRY) / 2.0)
			Art.draw_piece(self, "berry", Vector2(BERRY, BERRY))
			draw_set_transform(Vector2.ZERO)
