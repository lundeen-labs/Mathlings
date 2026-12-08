class_name WorldMap
extends Control
## Home: the four regions as big cards along a path, with Pip standing by the one
## you're pointing at. Locked regions are visibly locked (greyed, a lock badge that
## says what to finish first) and explain themselves when tapped, instead of opening
## a dead end. Grown-ups (settings) sits behind a simple parental question.

signal region_chosen(region_id: String)
signal grown_ups_requested

var cards: Dictionary = {}
var notice: Label
var pip: Pip
var found_label: Label


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("#eaf6fd")
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)
	var v := VBoxContainer.new()
	v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 22)
	add_child(v)

	var title := Label.new()
	title.text = "Wonderlings World"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 56)
	title.add_theme_color_override("font_color", Color("#8a5a00"))
	v.add_child(title)
	var sub := Label.new()
	sub.text = "Tap a place to play!"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(sub)

	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 26)
	v.add_child(row)
	for r in Skills.REGIONS:
		var card := RegionCard.new()
		card.region = r
		card.pressed.connect(_on_card.bind(r.id))
		card.focus_entered.connect(_move_pip.bind(r.id))
		card.mouse_entered.connect(_move_pip.bind(r.id))
		row.add_child(card)
		cards[r.id] = card

	notice = Label.new()
	notice.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	notice.add_theme_font_size_override("font_size", 28)
	notice.add_theme_color_override("font_color", Color("#7a4a00"))
	notice.set("accessibility_live", 1)
	v.add_child(notice)

	var bottom := HBoxContainer.new()
	bottom.alignment = BoxContainer.ALIGNMENT_CENTER
	bottom.add_theme_constant_override("separation", 30)
	v.add_child(bottom)
	found_label = Label.new()
	bottom.add_child(found_label)
	var grown := Button.new()
	grown.text = "Grown-ups"
	grown.custom_minimum_size = Vector2(200, 64)
	grown.pressed.connect(func(): grown_ups_requested.emit())
	bottom.add_child(grown)

	pip = Pip.new()
	pip.z_index = 30
	add_child(pip)
	refresh()
	_place_pip.call_deferred("number_meadow")


func refresh() -> void:
	for id in cards:
		cards[id].refresh()
	found_label.text = "Wonderlings found: %d of %d" % [Game.earned.size(), UiTheme.WONDERLINGS.size()]
	notice.text = ""


func focus_first() -> void:
	cards["number_meadow"].grab_focus()


func _on_card(id: String) -> void:
	if Skills.region_unlocked(id, Game.mastery, Game.bypass_locks):
		notice.text = ""
		region_chosen.emit(id)
	else:
		var waiting := Skills.blocking_region_name(id, Game.mastery)
		notice.text = "%s opens when you finish %s. Keep going!" % [Skills.region(id).name, waiting if waiting != "" else "the grove"]
		cards[id].wiggle()


func _move_pip(id: String) -> void:
	_place_pip(id)


func _place_pip(id: String) -> void:
	var card: Control = cards[id]
	var target := card.global_position + Vector2(card.size.x / 2.0 - pip.size.x / 2.0, -pip.size.y + 18)
	if not Game.motion_allowed() or pip.position == Vector2.ZERO:
		pip.position = target
		pip.set_meta("rest_y", target.y)
		return
	var t := create_tween()
	t.tween_property(pip, "position", target, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	t.tween_callback(func(): pip.set_meta("rest_y", target.y))
