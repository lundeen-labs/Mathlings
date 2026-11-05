/**
 * Base-ten blocks — build a number from towers of ten and single blocks. Drop
 * towers in the Tens zone and blocks in the Ones zone; ten blocks in the Ones zone
 * gather into one tower that springs over to the Tens zone (the regroup IS the
 * concept). A tower dropped on the empty Ones zone breaks back into ten blocks.
 * Plays on the shared {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — towers of ten and single blocks;
 *   pictorial — the same zones, moves and regroup drawn as sticks (tens) and
 *               small squares (ones) in ink-outlined zones;
 *   abstract  — the sentence only ("30 + 4 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * Hint highlight: the hint copy names "the place-value mat"; here that is both
 * zones, so `place-value-mat` is aliased to the tens and ones zones for the ring.
 *
 * Bamboo Bundler (`activity.loose`): the tray holds loose single sticks only. The
 * child puts sticks in the tie ring (the Ones zone): the tenth ties the ten into one
 * bundle that moves to the Bundles rack (the Tens zone). Sticks can also lie untied on
 * the loose pile; a bundle dropped there comes untied. The same regroup and break
 * effects below run it, with the tier passed so a bundle is drawn at the board's size.
 */

import { useEffect, useRef, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { onSceneEvent as subscribeToScene } from "../interaction/scene";
import {
  buildBaseTenScene,
  regroupOnesZone,
  settleBreakZone,
  unitHomesBounds,
  looseHomesBounds, // the loose board's tray area
  looseSupply, // how many loose sticks a loose board's tray holds
  TENS_ZONE,
  ONES_ZONE,
  LOOSE_ZONE, // the loose board's pile of untied sticks
} from "../scenes/baseTenScene";
import type { SnapTarget } from "../interaction/scene"; // a zone, for its caption
import type { SceneTier } from "../scenes/tier";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";

/** Hint-library snap names → this scene's snap ids. */
const SNAP_ALIASES = { "place-value-mat": [TENS_ZONE, ONES_ZONE] } as const;

export interface BaseTenBlocksProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BaseTenBlocks(props: BaseTenBlocksProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="base-ten" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <BaseTenBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function BaseTenBoard({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  bigCelebration,
  demonstrating,
  onAnswer,
  onSceneEvent,
  hintHighlight,
  tier,
}: BaseTenBlocksProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildBaseTenScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene, version } = interaction;

  // Regroup ten ones into a ten as soon as a dropped one fills the Ones zone, and break
  // a ten dropped on the Ones zone into ones. Both mutate the scene outside the hook's
  // notify, so force one re-render when either happens. The regroup waits for a one to
  // be DROPPED into the full zone, so a ten just broken into ones stays broken.
  const oneDropped = useRef(false);
  useEffect(
    () =>
      subscribeToScene(scene, (ev) => {
        if (ev.type === "drop" && ev.snapId === ONES_ZONE && scene.entities.get(ev.entityId)?.kind === "unit") {
          oneDropped.current = true;
        }
      }),
    [scene],
  );
  const [, setRegroupTick] = useState(0);
  const loose = activity.type === "base_ten_compose" && activity.loose === true; // Bamboo Bundler: a board of loose sticks
  useEffect(() => {
    const broke = settleBreakZone(scene, tier) !== null;
    const regrouped = oneDropped.current && regroupOnesZone(scene, tier); // a tied bundle is drawn at this tier's size
    oneDropped.current = false;
    if (broke || regrouped) setRegroupTick((t) => t + 1);
  }, [scene, version, tier]);

  return (
    <>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        demonstrating={demonstrating}
        tier={tier}
        hintHighlight={hintHighlight}
        snapAliases={SNAP_ALIASES}
        label={boardLabel(loose, tier)} // the play area's name, in the words of what it shows
        snapCaption={(snap) => zoneCaption(snap, loose, tier)} // each zone's visible caption
        decorBounds={loose ? looseHomesBounds(looseSupply(activity.value)) : unitHomesBounds()} // room for every tray home
      />
      <DoneButton testId="baseten-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}

/**
 * The play area's accessible name. Inputs: whether the board is Bamboo Bundler's loose board and
 * the tier. Returns the name in the words of what the board shows (towers and blocks, sticks and
 * squares, or loose sticks and marks with a tie ring).
 */
function boardLabel(loose: boolean, tier: SceneTier): string {
  if (loose) { // loose (Bamboo Bundler) board
    return tier === "pictorial" // loose board name depends on the tier
      ? "Tens, a tie ring and loose marks, with single marks to tie into tens" // the ink drawing of the loose board
      : "Bundles rack, a tie ring and loose sticks, with single bamboo sticks to tie into bundles"; // the story board
  }
  return tier === "pictorial" // build board name depends on the tier
    ? "Tens zone and ones zone, with sticks of ten and single squares to build with" // ink drawing wording
    : "Tens zone and ones zone, with towers of ten and single blocks to build with"; // story board wording
}

/**
 * A zone's visible caption. Inputs: the zone, whether the board is loose and the tier. Returns
 * "Tens" / "Ones" on the build board; "Bundles" (or "Tens"), "Tie ring" and "Loose sticks" (or
 * "Loose marks") on the loose board; nothing for the undrawn break spot.
 */
function zoneCaption(snap: SnapTarget, loose: boolean, tier: SceneTier): string | undefined {
  const pictorial = tier === "pictorial"; // the ink drawing names marks, not sticks
  if (snap.id === TENS_ZONE) return loose && !pictorial ? "Bundles" : "Tens"; // where the tied tens rest
  if (snap.id === ONES_ZONE) return loose ? "Tie ring" : "Ones"; // the ring that ties ten into one
  if (snap.id === LOOSE_ZONE) return pictorial ? "Loose marks" : "Loose sticks"; // the untied pile
  return undefined; // the break spot is drawn as the zone it lies over
}
