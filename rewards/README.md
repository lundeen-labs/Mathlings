# rewards/

The thin reward layer: collectible **Mathlings** (creatures), each bound 1:1 to a skill in the
mastery DAG. A Mathling is earned **when its skill is mastered** — the reward is contingent on
genuine progress, never random. This is deliberately the *only* persistent reward and acts as a
currency sink (spec §12), with **no timers, streaks, leaderboards, or variable-ratio mechanics**,
to avoid the overjustification effect (extrinsic rewards collapsing intrinsic interest, more severe
in children).

## Contents

- **`catalog.ts`** — `MATHLINGS` (one per skill node: 17 since Wave 1a, 20 since Wave 1b's F2 added Onny,
  Twinny and Hefty, appended; the 4 gateway skills yield rarer "guardian" Mathlings) and `REGIONS` (the six
  live Jungle places in map order: Banana Grove, Lily Pond, Tower Cliffs, Seesaw River, then Jaguar Rocks with
  Sage and Hammock Hollow with Zen, opened with Wave 1a). Lily Pond lists its skills in teaching order (make ten,
  counting on, doubles, adding within 20); Seesaw River's heavier and lighter is appended last, because
  Palette's heart reads each place's first skill (`docs/curriculum/delivery/wave-1b.md` E4).
  `mathlingForSkill(skill)` looks up the creature bound to a skill. The catalog's `gateway` flags mirror
  the DAG's gateway nodes, and each Mathling's `concept` is its skill's `topic` (tests assert both so they
  can't drift). Mathling ids are save keys and never change; a test pins the list.
- **`rewardCatalog.ts`** — every sticker, character, background and theme with its earning rule (64 items:
  31 stickers, 20 characters, 6 backgrounds, 7 themes).
  A place opened before its painting ships (Jaguar Rocks, Hammock Hollow) has its stickers but no
  background yet. `SKILL_STICKER_ORDER` lists each place's skills in the order they joined it; a skill
  sticker's picture and its page in the sticker book follow that order, so a skill inserted into a place
  (count_sequence at Banana Grove in Wave 1a; counting on and doubles at Lily Pond in Wave 1b) goes last and
  never repaints a sticker a child owns.
  Mathlings have no art of their own yet: the first eight (`GUIDE_PICTURED_MATHLINGS`) keep borrowing
  their place's guide's idle frame, as before, so a chosen buddy keeps its look; every later Mathling
  (the nine of Wave 1a, the three of Wave 1b, and any to come) is a **name card** (`NAME_CARD`, `{ source: "name-card", file: "" }`):
  its name only, never invented art or another animal (`docs/curriculum/architecture.md` §2.3 step 5).
- **`rewardArt.tsx`** — `rewardArtUrl(item)` (an empty string for a name card, which has no file),
  `hasPicture(item)`, `NameCard` (the name set large on a plain card, drawn where the picture would be:
  the chooser's Buddy tab, faded like a picture when not earned yet), `countWords` and the state icons.
  The map's title shows a buddy with an empty picture URL by its name (`worldmap/WorldMapView.tsx`).
- **`earn.ts`** — the earning engine: `earnedItems(mastery, owned)` returns the catalogue items newly
  earned, only ever adding. A place or land rule asks only for the skills that have at least one item
  to play (`placeSkills`, `landSkills`, the story's `placeGoal`), so a skill with nothing to play yet
  (Quick looks until Wave 1b) never blocks a thank-you sticker or the Jungle. `stampsKept(owned)` reads
  the places and lands already helped from the rewards owned, so the story keeps those stamps when a
  place later asks for more.
- **`award.ts`** — pure, deterministic award logic over `MasteryState`:
  - `earnedMathlings(mastery)` — every Mathling whose skill has BKT `P(known) ≥ MASTERY_THRESHOLD`.
  - `newlyEarned(mastery, owned)` — earned minus already-collected; what to surface + persist after a
    mastery update.

## Jungle Friends

The child sees the collection as **Jungle Friends** (`CollectionView.tsx`): Tyler's ten jungle animals,
each with friendship hearts. `friends.ts` says which mastered skills grow which friendship (the six
station guides with their station's skills, so Sage and Zen grow with Jaguar Rocks and Hammock Hollow;
Newton with the four gateway checkpoints; Palette with each station's first skill; Journey with every
skill, and so on), read straight from the stored Mathling ids, so progress saved before the jungle revamp
keeps its friendships. One exception: in Wave 1a Sage's and Zen's hearts were re-keyed to their own new
places' skills, so a save from before shows their hearts empty (Sage had counted the last skill of each
of the four first places, Zen the making-ten and tens-and-ones skills) until the child masters Jaguar
Rocks or Hammock Hollow skills. `FriendshipMoment.tsx` is the banner shown when a skill is mastered: the station's guide
plays its level-3 celebration with Journey the Butterfly, and the words praise the practising.

## Persistence

Collected Mathling ids live in the IndexedDB `collection` store (`{ id, unlockedAt }`), already in the
schema and already covered by the export/restore snapshot. The session loop (shell) calls `newlyEarned`
after each mastery update and persists any new ids via `putCollected`.

## Depends on

`core/` (SkillId), `mastery/` (isMastered, MasteryState); the views use `game/characters` and
`game/environment`. No persistence imports.
