# game/

The play surface and its jungle dressing: `Stage.tsx` (one accessible SVG layer, pieces that are
real buttons), the piece and board art (`art.tsx`, `boards.tsx`), the cast (`characters/`), the
backdrops (`environment/`), physics (`physics/`, `usePhysics.ts`), particles, the palette, viewport
and board-fit rules, and who hosts each activity (`guides.ts`).

Each piece is a button named for its story object ("coconut 3") and described by where it is, by the
slot's own name: "coconut 3, placed in left shell", or "free" in the tray. On Coconut Spill the shell
holding a coconut is the answer, so a screen reader hears it every time focus reaches the piece.

On the Stage a slot carries `data-snap-id`, and a hint ring glowing round it carries `data-ring-for`
(the slot's id), so `[data-snap-id]` always reads slots, never a ring, while a hint or Newton's
demonstration glows. A stone on a tilted seesaw pan is hit-tested where it is drawn (the Stage sets
`scene.hitOffset` from the physics' `offsetOf`), and a drop is caught where the tilted pan is drawn
(`scene.snapOffset` from `snapOffsetOf`, read by `resolveSnap` and the drag's lean; Wave 1b F5, W5), so a
stone lifted a little way off a low pan goes home. The guide's demonstration (`demoMove`) carries a
piece the way the item asks: to the slot the scene names (`demoTo`: Count On From the Bigger's bigger
addend), into a slot, one tick along, or, where the scene says `demoTakesOut`, the last placed piece home.
A renderer's own moves use `moveEntityToSnap(..., { silent: true })`: the Stage draws the piece moving
there on its next render, but its live region and every scene listener hear nothing.

The Stage scales its scene to fit its box (`boardFit.ts`: the height the box leaves, `sceneRoomInBox`) and centres
it in the stage's width at the last fit, kept in state (Wave 1b F7): a box that narrows or widens with the scale
unchanged (a board fitted by its height, beside Newton's docked column or as his offer goes) re-centres, where
reading the width while drawing left the scene centred for the old width, hanging past the box's edge.
`boardFit.ts` also answers whether a board can give up room beside it (`player/ActivityPlayer.tsx` asks after
docking Newton's column on a sideways phone): `slotWidth` (how large it is drawn, from its first drop slot, which
physics never moves), `boardReach` (what of it a press at its centre does not reach, by the phone gate's rule: a
piece, key or choice must take the press itself, a free piece may hand it to another free piece of its sort, a
slot to anything of the board's own; and how far the frame overflows) and `boardKeepsClear` (nothing newly out of
reach, no further overflow, and, drawn smaller, no piece, free or placed, newly under 24 px from its nearest
neighbour: the phone gate measures free pieces only, but a frame of placed coconuts packed that close fails axe
`target-size`, so the column holds placed ones to it too).

On a seesaw each body weighs its `mass` in stones (`physics/world.ts` `Body.mass`, default 1; `leverLoads`
sums it), read from the scene's `data.mass` at the start and on every sync (`usePhysics.ts`): Which Is
Heavier?'s things weigh what their scene says, and every stone of Make It Balance, Swap Sides, Mystery
Stone and free play still weighs one (a test renders one board per kind, tier and pair of starting loads).

## Who hosts an activity (`guides.ts`)

`JUNGLE_REGIONS` names the six live Jungle places and their hosts (Beaker, Rhythm, Atlas, Pixel, and,
since Wave 1a, Sage at Jaguar Rocks and Zen at Hammock Hollow). `regionOf(activity)` is the region of
its first skill found in `REGIONS`; `regionByType(activity)` places an item by its kind alone, and a
test holds the two equal for every item. Every Wave 1a kind is already placed by its home skill, so a
family's first item reads in its host's voice: One More Banana and Number Showdown at Jaguar Rocks;
Hop On the Log, Coconut Spill, Under the Leaf and Five-Finger Facts at Hammock Hollow; Start Here,
Vine Climb by Tens and Coconut Countdown on Banana Grove's vines (`numberLineTheme`: the bed only for a
count back from ten or less). Wave 1b's eight are placed the same way (F3), each rule before the size
rules so a kind keeps its place at every size: Hop Off the Log and Nest Story at Hammock Hollow; Pond
Reflection (its doubles past ten too) and Count On From the Bigger at Lily Pond, the latter on Rhythm's
pond (`numberLineTheme`); Jaguar Spots at Jaguar Rocks; Another Way to Build, Fair Seesaw? and Which Is
Heavier? already resolve by type. `FIRST_TRY_CHEER` has a cheer for each region. The painted scene a region
plays in is `environment/JungleBackdrop.tsx` `regionVariant` (the jungle path for a place whose
painting is not drawn yet). A warm-up from another place (`hostedBy`) is drawn on the host's cells
(basket, raft or crates) only when it is a default ten-frame of up to ten or a default make-ten frame;
every Wave 1a kind keeps its own board (`boardThemeFor`), since none was checked on a host's theme. The
ask then names the board drawn (`stories/tenFrame.ts` `onBoard`): Beaker asks for "7 bananas on the
raft" at Lily Pond and "in the crate" at Tower Cliffs, never "my basket" over another guide's cells; on
its own board, or a host that does not redraw it, the item keeps its own words. One More Banana stays
on the basket at every size, its teen baskets included (the fill_to rule comes before the crate rule).

## Story framing (`story.ts` + `stories/`)

`storyFor(activity, level)` is the guide's ask and `praiseFor(activity, firstTry, level, strategy?)` the
process praise for the celebration beat; `strategy` is the celebrated grade's (Wave 1b F4), handed to
`numberLinePraise`, the one family whose kind names one (Count On From the Bigger's copy is its package's;
until then the praise does not depend on it). Both only dispatch on type: each family's copy, at every CPA tier,
lives in `stories/<family>.ts` (`tenFrame`, `makeTen`, `numberLine`, `baseTen`, `balance`, `compare`,
`fact`), each exporting `<family>Story(activity, level)` and `<family>Praise(activity, lead, level)`.
`stories/shared.ts` holds `plural` and the abstract-tier ask and praise the spatial families share.

`story.ts` keeps what every family shares: the `Story` and `PieceSkin` types, `FIRST_TRY_CHEER` and
the praise lead, `skinFor` (the skin each scene entity kind wears at a tier) and `pieceLabel` (a
piece's screen-reader name in its story's words). A family package edits only its own
`stories/<family>.ts`. `skinFor` already routes every Wave 1a kind to its catalogue skin, so no family
edits it: `firefly` (Firefly Count's scatter counters), `froglet` (Hop On the Log's join counters),
bananas for One More Banana (`fill_to`, at any size) and Under the Leaf (`make_ten:hidden`), coconuts
for Coconut Spill, and `cane` for Bamboo Bundler's loose ones (`base_ten_compose:bundle`), which
`pieceLabel` names "bamboo stick" and, joined into a ten, "(ten bamboo sticks joined)". The number
line and balance kinds keep their type's marker and stones. Wave 1b (F5): little frogs for Hop Off the
Log and Pond Reflection and birds for Nest Story, before the teen-nut size rule; the skins `bird`,
`feather`, `leaf`, `mango`, `pineapple`, `basket`, `sack` and `box`, each with its screen-reader noun. A
scene whose pieces of one kind are different things (Which Is Heavier?'s two) names each piece's skin in
`Entity.data.skin`, which `skinOf(activity, entity, tier)` reads before `skinFor`; the Stage reads
`skinOf` for every piece it draws or names, and a name that is not a skin is ignored.

The story tests in `game.test.ts` run across every family through `storyFor` and `praiseFor`.

## Pieces (`art.tsx` + `pieces/`)

`PieceArt` draws every skin as hand-built SVG in a 100-unit box; each skin differs by shape, not
only colour. A locked pre-fill (a piece already given, which the child cannot move) keeps its shape
with a pale fill and a dashed outline (banana, coconut, nut, stone, firefly, frog, cane and dot; the
little monkey is drawn faded). `pieces/Firefly.tsx` (Firefly Count's fireflies) and `pieces/Froglet.tsx`
(Hop On the Log's little frogs) are finished drawings, each with its pictorial and locked forms;
`pieces/Cane.tsx` (Bamboo Bundler's loose bamboo stick) is still the F0.4 placeholder, a thin jointed
stick that reads small on a phone (a wider, tied-bundle drawing is open; see architecture.md §6).
Wave 1b's placeholders (F5): `pieces/Bird.tsx` (Nest Story's birds; the TenFrame package's afterwards)
and `pieces/JungleObjects.tsx` (`JungleObject`: Which Is Heavier?'s feather, leaf, mango, pineapple and
its closed basket, sack and box; the Balance package's). Two still looks a scene asks of any piece in
`Entity.data`: `reflected` (upside down, see-through, under a ripple line: Pond Reflection's frogs in the
water) and `plain` (an empty box the piece's size: Which Is Heavier?'s pictorial tier). `art.test.tsx`
checks every new skin draws, that locked pieces are dashed and the two looks.

`decor/` holds the boards a Wave 1a family draws under its own slots and pieces, in scene coordinates
and aria-hidden (the pieces' own names tell what is where): `decor/tenFrame.tsx` draws Firefly Count's
glass jar beside a dusk meadow (a firefly in the jar glows) and Hop On the Log's log over the pond, and
One More Banana reuses Beaker's woven basket from `boards.tsx`, one per ten; `decor/makeTen.tsx` draws
Under the Leaf's leaf and basket and Coconut Spill's two shells and sand.
