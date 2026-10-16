/**
 * Base-ten blocks — build a number from towers of ten and single blocks. Drop
 * towers in the Tens zone and blocks in the Ones zone; ten blocks in the Ones zone
 * snap together into one tower that moves to the Tens zone (the regroup IS the
 * concept). Plays on the shared {@link Stage}.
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

import { useEffect, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildBaseTenScene, regroupOnesZone, TENS_ZONE, ONES_ZONE } from "../scenes/baseTenScene";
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

  // Regroup ten ones into a ten as soon as the Ones zone fills (mutates the scene
  // outside the hook's notify, so force one re-render when it happens).
  const [, setRegroupTick] = useState(0);
  useEffect(() => {
    if (regroupOnesZone(scene)) setRegroupTick((t) => t + 1);
  }, [scene, version]);

  return (
    <>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        tier={tier}
        hintHighlight={hintHighlight}
        snapAliases={SNAP_ALIASES}
        label={
          tier === "pictorial"
            ? "Tens zone and ones zone, with sticks of ten and single squares to build with"
            : "Tens zone and ones zone, with towers of ten and single blocks to build with"
        }
        snapCaption={(snap) => (snap.id === TENS_ZONE ? "Tens" : snap.id === ONES_ZONE ? "Ones" : undefined)}
      />
      <DoneButton testId="baseten-done" onClick={interaction.commit} disabled={celebrating} />
    </>
  );
}
