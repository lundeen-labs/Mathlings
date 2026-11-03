# game/

The play surface and its jungle dressing: `Stage.tsx` (one accessible SVG layer, pieces that are
real buttons), the piece and board art (`art.tsx`, `boards.tsx`), the cast (`characters/`), the
backdrops (`environment/`), physics (`physics/`, `usePhysics.ts`), particles, the palette, viewport
and board-fit rules, and who hosts each activity (`guides.ts`).

## Story framing (`story.ts` + `stories/`)

`storyFor(activity, level)` is the guide's ask and `praiseFor(activity, firstTry, level)` the process
praise for the celebration beat. Both only dispatch on type: each family's copy, at every CPA tier,
lives in `stories/<family>.ts` (`tenFrame`, `makeTen`, `numberLine`, `baseTen`, `balance`, `compare`,
`fact`), each exporting `<family>Story(activity, level)` and `<family>Praise(activity, lead, level)`.
`stories/shared.ts` holds `plural` and the abstract-tier ask and praise the spatial families share.

`story.ts` keeps what every family shares: the `Story` and `PieceSkin` types, `FIRST_TRY_CHEER` and
the praise lead, `skinFor` (the skin each scene entity kind wears at a tier) and `pieceLabel` (a
piece's screen-reader name in its story's words). A family package edits only its own
`stories/<family>.ts`. The skins include the two Wave 1a counters, `firefly` (Firefly Count's scatter
items) and `froglet` (Hop On the Log's join items); `skinFor` already routes those kinds to them.

The story tests in `game.test.ts` run across every family through `storyFor` and `praiseFor`.

## Pieces (`art.tsx` + `pieces/`)

`PieceArt` draws every skin as hand-built SVG in a 100-unit box; each skin differs by shape, not
only colour. A locked pre-fill (a piece already given, which the child cannot move) keeps its shape
with a pale fill and a dashed outline (banana, coconut, nut, stone, firefly, frog and dot; the
little monkey is drawn faded). `pieces/Firefly.tsx` and `pieces/Froglet.tsx` are placeholder drawings that the ten-frame
package owns and finishes; `art.test.tsx` checks every new skin draws and that locked pieces are dashed.
