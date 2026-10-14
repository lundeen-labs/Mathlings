class_name BaseTenBoard
extends Board
## Base-ten: build a number from towers of ten and single blocks. Towers go in the
## Tens zone, blocks in the Ones zone. Ten blocks in the Ones zone JOIN into one
## tower that moves to the Tens zone (the regroup IS the place-value concept), and
## the tray refills with fresh blocks so the child can keep building.

const UNIT := 44.0
const ROD := Vector2(44, 440)
const GAP := 6.0
const TOP := 40.0

var tens_zone: Slot
var ones_zone: Slot
var _unit_origins: Array = []
var _unit_serial := 0
var _ten_serial := 0


func build() -> void:
	var zone_h := ROD.y + 16
	var tens_w := 10 * (ROD.x + GAP) + GAP
	var ones_w := 3 * (UNIT + GAP) + GAP
	tens_zone = _make_slot(Slot.Style.ZONE, Vector2(tens_w, zone_h), 10, ["rod"], "tens zone")
	tens_zone.caption = "Tens"
	add_slot(tens_zone, Vector2(0, TOP))
	ones_zone = _make_slot(Slot.Style.ZONE, Vector2(ones_w, zone_h), 10, ["unit"], "ones zone")
	ones_zone.caption = "Ones"
	add_slot(ones_zone, Vector2(tens_w + 48, TOP))

	# The tray sits to the RIGHT of the zones, so the board is wide rather than
	# tall and scales up on a landscape tablet (bigger targets for small fingers).
	var tray_x := tens_w + 48 + ones_w + 44
	var tray_top := TOP
	for i in 9:
		var p := _make_piece("rod", "tower", ROD, "tower of ten %d" % (i + 1))
		add_piece(p, Vector2(tray_x + ROD.x / 2.0 + i * (ROD.x + 8), tray_top + 8 + ROD.y / 2.0))
	var units_x := tray_x + 9 * (ROD.x + 8) + 22
	for i in 10:
		var c := Vector2(units_x + (i % 2) * (UNIT + 10) + UNIT / 2.0, tray_top + 8 + (i / 2) * (UNIT + 10) + UNIT / 2.0)
		_unit_origins.append(c)
		_add_unit(c)
	design_size = Vector2(units_x + 2 * (UNIT + 10) + 8, TOP + zone_h + 12)


func _add_unit(c: Vector2) -> Piece:
	_unit_serial += 1
	var p := _make_piece("unit", "block", Vector2(UNIT, UNIT), "single block %d" % _unit_serial)
	add_piece(p, c)
	if not interactive:
		p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return p


func after_change() -> void:
	if ones_zone.occupants.size() < 10:
		return
	# Ten ones make a ten: the blocks join into one tower that moves to Tens.
	var units := ones_zone.occupants.duplicate()
	var had_focus := units.any(func(u): return u.has_focus())
	var at := ones_zone.center()
	for u in units:
		ones_zone.occupants.erase(u)
		pieces.erase(u)
		u.queue_free()
	ones_zone.refresh()
	_ten_serial += 1
	var rod := _make_piece("rod", "tower", ROD, "tower made from ten blocks %d" % _ten_serial)
	add_piece(rod, at, false)
	place(rod, tens_zone)
	var fresh: Array = []
	for c in _unit_origins:
		fresh.append(_add_unit(c))
	announce("Ten ones make a ten!")
	if had_focus and not fresh.is_empty():
		fresh[0].grab_focus.call_deferred()


## A tower made from ten ones has no tray. A tap leaves it where it is; dragging it
## OUT of the Tens zone and letting go puts it away (so an overshoot can be undone —
## the tray already holds fresh blocks, so nothing is lost).
func send_home(p: Piece) -> void:
	if not p.has_origin and p.kind == "rod" and p.slot == null:
		pieces.erase(p)
		p.queue_free()
		announce("Tower put away")
		after_change()
		changed.emit()
		return
	super.send_home(p)


func tens() -> int:
	return tens_zone.occupants.size()


func ones() -> int:
	return ones_zone.occupants.size()


func answer():
	return tens() * 10 + ones()
