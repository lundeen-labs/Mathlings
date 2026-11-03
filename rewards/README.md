# rewards/

The thin reward layer: collectible **Mathlings** (creatures), each bound 1:1 to a skill in the
mastery DAG. A Mathling is earned **when its skill is mastered** — the reward is contingent on
genuine progress, never random. This is deliberately the *only* persistent reward and acts as a
currency sink (spec §12), with **no timers, streaks, leaderboards, or variable-ratio mechanics**,
to avoid the overjustification effect (extrinsic rewards collapsing intrinsic interest, more severe
in children).

## Contents

- **`catalog.ts`** — `MATHLINGS` (one per skill node, 17 since Wave 1a; the 4 gateway skills yield rarer
  "guardian" Mathlings) and `REGIONS` (the six live Jungle places in map order: Banana Grove, Lily Pond,
  Tower Cliffs, Seesaw River, then Jaguar Rocks with Sage and Hammock Hollow with Zen, opened with Wave 1a).
  `mathlingForSkill(skill)` looks up the creature bound to a skill. The catalog's `gateway` flags mirror
  the DAG's gateway nodes, and each Mathling's `concept` is its skill's `topic` (tests assert both so they
  can't drift). Mathling ids are save keys and never change; a test pins the list.
- **`rewardCatalog.ts`** — every sticker, character, background and theme with its earning rule (58 items).
  A place opened before its painting ships (Jaguar Rocks, Hammock Hollow) has its stickers but no
  background yet.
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
keeps its friendships. `FriendshipMoment.tsx` is the banner shown when a skill is mastered: the station's guide
plays its level-3 celebration with Journey the Butterfly, and the words praise the practising.

## Persistence

Collected Mathling ids live in the IndexedDB `collection` store (`{ id, unlockedAt }`), already in the
schema and already covered by the export/restore snapshot. The session loop (shell) calls `newlyEarned`
after each mastery update and persists any new ids via `putCollected`.

## Depends on

`core/` (SkillId), `mastery/` (isMastered, MasteryState); the views use `game/characters` and
`game/environment`. No persistence imports.
