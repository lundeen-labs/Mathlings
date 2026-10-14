class_name FactBoard
extends Board
## Fact recall: the equation in big type and a child-friendly number pad (big keys,
## no keyboard needed; a physical keyboard's digits also work). Done commits.

var typed := ""
var display: Label
var keys: Array = []


func build() -> void:
	design_size = Vector2(620, 470)
	var eq := Label.new()
	eq.text = "%d %s %d =" % [activity.a, activity.op, activity.b]
	eq.add_theme_font_size_override("font_size", 64)
	eq.position = Vector2(40, 10)
	add_child(eq)
	display = Label.new()
	display.text = "?"
	display.add_theme_font_size_override("font_size", 64)
	display.position = Vector2(400, 10)
	display.set("accessibility_live", 1)
	add_child(display)
	var labels := ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", ""]
	for i in labels.size():
		var t: String = labels[i]
		if t == "":
			continue
		var b := Button.new()
		b.text = "back" if t == "⌫" else t
		b.size = Vector2(130, 80)
		b.position = Vector2(100 + (i % 3) * 145, 110 + (i / 3) * 90)
		b.add_theme_font_size_override("font_size", 36)
		b.set("accessibility_name", "delete" if t == "⌫" else t)
		b.pressed.connect(press.bind("back" if t == "⌫" else t))
		add_child(b)
		keys.append(b)


func press(k: String) -> void:
	if not interactive:
		return
	if k == "back":
		typed = typed.substr(0, maxi(0, typed.length() - 1))
	elif typed.length() < 2:
		typed += k
	display.text = typed if typed != "" else "?"
	changed.emit()


func _unhandled_key_input(event: InputEvent) -> void:
	if not interactive or not (event is InputEventKey) or not event.pressed:
		return
	var code: int = event.keycode
	if code >= KEY_0 and code <= KEY_9:
		press(str(code - KEY_0))
	elif code == KEY_BACKSPACE:
		press("back")


func set_interactive(on: bool) -> void:
	interactive = on
	for b in keys:
		b.disabled = not on


func answer():
	return int(typed) if typed != "" else -1
