/**
 * Base-ten blocks — build a number from towers of ten and single blocks. Drop
 * towers in the Tens zone and blocks in the Ones zone; ten blocks in the Ones zone
 * gather into one tower that springs over to the Tens zone (the regroup IS the
 * concept). A tower dropped on the empty Ones zone breaks back into ten blocks.
 * Plays on the shared {@link Stage}.
 *
 * Bamboo Bundler (`base_ten_compose:bundle`) gives a tray of loose bamboo sticks and
 * no tens (`supply`): the child drops sticks one at a time, and every tenth stick ties
 * the ten in the Ones zone into one bundle that moves to the Tens zone (unitising).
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
 */

import { useEffect, useMemo, useRef, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { onSceneEvent as subscribeToScene } from "../interaction/scene";
import {
  buildBaseTenScene,
  regroupOnesZone,
  settleBreakZone,
  unitHomesBounds,
  TENS_ZONE,
  ONES_ZONE,
} from "../scenes/baseTenScene";
import type { SceneTier } from "../scenes/tier";
import { asBaseTen } from "./baseTenLayout";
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
  const supply = useMemo(() => asBaseTen(activity).supply, [activity]);
  /** Bamboo Bundler: the tray holds only loose ones, and every ten is ten of them tied together. */
  const bundling = supply.rods === 0;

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
  useEffect(() => {
    const broke = settleBreakZone(scene, tier, supply) !== null;
    const regrouped = oneDropped.current && regroupOnesZone(scene, tier);
    oneDropped.current = false;
    if (broke || regrouped) setRegroupTick((t) => t + 1);
  }, [scene, version, tier, supply]);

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
        label={
          bundling
            ? tier === "pictorial"
              ? "Tens zone and ones zone, with single squares; ten squares in the ones zone join into a stick of ten"
              : "Tens zone and ones zone, with loose bamboo sticks; ten sticks in the ones zone tie into a bundle of ten"
            : tier === "pictorial"
              ? "Tens zone and ones zone, with sticks of ten and single squares to build with"
              : "Tens zone and ones zone, with towers of ten and single blocks to build with"
        }
        snapCaption={(snap) => (snap.id === TENS_ZONE ? "Tens" : snap.id === ONES_ZONE ? "Ones" : undefined)}
        decorBounds={unitHomesBounds(supply)}
      />
      <DoneButton testId="baseten-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
