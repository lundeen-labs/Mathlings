# Godot Manipulative Boards & Art

GDScript manipulative board controllers, drag/snap slot primitives, vector artwork, and per-activity boards mirroring the web game.

## Inventory

- `board.gd`, `board.gd.uid` — Base manipulative surface controller (tap-to-place, drag-to-snap, return home).
- `piece.gd`, `piece.gd.uid` — Draggable/focusable board piece control.
- `slot.gd`, `slot.gd.uid` — Snap target container slot.
- `art.gd`, `art.gd.uid` — Vector rendering helpers for board piece skins.
- `ten_frame_board.gd`, `ten_frame_board.gd.uid` — Ten-frame and make-ten board implementation.
- `number_line_board.gd`, `number_line_board.gd.uid` — Number-line frog jump board implementation.
- `base_ten_board.gd`, `base_ten_board.gd.uid` — Base-ten rods and cubes board implementation.
- `balance_board.gd`, `balance_board.gd.uid` — Pan-balance seesaw board implementation.
- `compare_board.gd`, `compare_board.gd.uid` — Quantity comparison piles board implementation.
- `fact_board.gd`, `fact_board.gd.uid` — Fast fact-recall keypad board implementation.

## Progress Log

### 2026-12-10
- Added `godot/scripts/board/README.md`.
