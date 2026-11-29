# rewards/

The thin reward layer: collectible **Mathlings** (creatures), each bound 1:1 to a skill in the
mastery DAG. A Mathling is earned **when its skill is mastered** — the reward is contingent on
genuine progress, never random. This is deliberately the *only* persistent reward and acts as a
currency sink (spec §12), with **no timers, streaks, leaderboards, or variable-ratio mechanics**,
to avoid the overjustification effect (extrinsic rewards collapsing intrinsic interest, more severe
in children).

## Contents

- **`catalog.ts`** — `MATHLINGS` (one per skill node; the 4 gateway skills yield rarer "guardian"
  Mathlings) and `REGIONS` (world-map clusters ≈ skill clusters). `mathlingForSkill(skill)` looks up
  the creature bound to a skill. The catalog's `gateway` flags mirror the DAG's gateway nodes (a test
  asserts this so the two can't drift).
- **`award.ts`** — pure, deterministic award logic over `MasteryState`:
  - `earnedMathlings(mastery)` — every Mathling whose skill has BKT `P(known) ≥ MASTERY_THRESHOLD`.
  - `newlyEarned(mastery, owned)` — earned minus already-collected; what to surface + persist after a
    mastery update.

## Rewards in every open land

`rewardCatalog.ts` builds the stickers from `story/lands.ts`, not from `REGIONS`: every live place
(`livePlaces`) of every land with `status: "open"` gets one sticker per skill (its guide celebrating)
and a thank-you sticker with its name (its guide waving); every open land besides the Jungle gives
its `souvenir` as a sticker for helping all its live places (the Coral Reef's "Shiny shell porthole",
pictured by the land's painted map). An area or a land that opens there gets its stickers, and the
sticker book its section (`STICKER_SECTIONS`), with no edit here (`openPlaces.test.ts`).

The 8 Mathlings stay the Jungle's: they have no art of their own (each card borrows its region
guide's frame) and creature art is painted offline on the GPU machine (`scripts/sprites`), so other
lands' skills earn stickers and souvenirs, not Mathlings.

## Jungle Friends

The child sees the collection as **Jungle Friends** (`CollectionView.tsx`): Tyler's ten jungle animals,
each with friendship hearts. `friends.ts` says which mastered skills grow which friendship (station
guides with their station's skills, Newton with the four gateway checkpoints, Journey with every skill,
and so on), read straight from the stored Mathling ids, so progress saved before the jungle revamp keeps
its friendships. `FriendshipMoment.tsx` is the banner shown when a skill is mastered: the station's guide
plays its level-3 celebration with Journey the Butterfly, and the words praise the practising.

## Persistence

Collected Mathling ids live in the IndexedDB `collection` store (`{ id, unlockedAt }`), already in the
schema and already covered by the export/restore snapshot. The session loop (shell) calls `newlyEarned`
after each mastery update and persists any new ids via `putCollected`.

## Depends on

`core/` (SkillId), `mastery/` (isMastered, MasteryState); the views use `game/characters` and
`game/environment`. No persistence imports.
