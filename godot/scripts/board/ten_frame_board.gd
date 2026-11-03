class_name TenFrameBoard
extends Board
## Ten-frame (and make-ten): a berry basket of 10 cells — two baskets for teen
## numbers, so 14 reads as "a full ten and 4 more". Make-ten starts with `addend`
## LOCKED berries (lighter, dashed, not movable); the answer counts only the berries
## the child added. A tray of berries sits beside the basket.

const CELL := 84.0
const GAP := 10.0
const PAD := 16.0
const BERRY := 66.0
const TRAY_PITCH := 78.0
const FRAME_GAP := 18.0

var frames := 1
var frame_rects: Array = []


func build() -> void:
	var make_ten: bool = activity.type == "make_ten"
	frames = 2 if activity.get("frames", 1) == 2 else 1
	var frame_w := PAD * 2 + 5 * CELL + 4 * GAP
	var frame_h := PAD * 2 + 2 * CELL + GAP
	var idx := 0
	for f in frames:
		var top := f * (frame_h + FRAME_GAP)
		frame_rects.append(Rect2(Vector2(0, top), Vector2(frame_w, frame_h)))
		for row in 2:
			for col in 5:
				idx += 1
				var s := _make_slot(Slot.Style.CELL, Vector2(CELL, CELL), 1, ["counter"], "cell %d" % idx)
				add_slot(s, Vector2(PAD + col * (CELL + GAP), top + PAD + row * (CELL + GAP)))
	var frames_h: float = frames * frame_h + (frames - 1) * FRAME_GAP

	# the tray, to the right of the basket
	var supply := 10 * frames
	var cols := 3 if frames == 1 else 4
	var tray_x := frame_w + 40.0 + BERRY / 2.0
	var n := 0
	for i in supply:
		var c := Vector2(tray_x + (i % cols) * TRAY_PITCH, BERRY / 2.0 + 6 + (i / cols) * TRAY_PITCH)
		var p := _make_piece("counter", "berry", Vector2(BERRY, BERRY), "berry %d" % (i + 1))
		add_piece(p, c)
		n = i
	var tray_h := (int(ceil(float(supply) / cols))) * TRAY_PITCH
	design_size = Vector2(tray_x + (cols - 1) * TRAY_PITCH + BERRY / 2.0 + 8, maxf(frames_h, tray_h) + 8)

	if make_ten:
		for i in int(activity.addend):
			var lp := _make_piece("counter", "berry", Vector2(BERRY, BERRY), "berry already in the basket")
			lp.locked = true
			add_piece(lp, slots[i].center(), false)
			place(lp, slots[i], false)
		announce("")


func answer():
	var n := 0
	for s in slots:
		n += count_in(s)
	return n


func _draw() -> void:
	for r in frame_rects:
		Art.rounded_box(self, r, Art.WOOD, Art.WOOD_DARK, 20, 4)
