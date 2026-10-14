/**
 * Base-ten blocks — build a number from towers of ten and single blocks. Drop
 * towers in the Tens zone and blocks in the Ones zone; ten blocks in the Ones zone
 * snap together into one tower that moves to the Tens zone (the regroup IS the
 * concept). Plays on the shared {@link Stage}.
 */

import { useEffect, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildBaseTenScene, regroupOnesZone, TENS_ZONE, ONES_ZONE } from "../scenes/baseTenScene";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";

export interface BaseTenBlocksProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BaseTenBlocks({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onAnswer,
  onSceneEvent,
  cpaLevel,
}: BaseTenBlocksProps) {
  const level = cpaLevel ?? activity.cpa;
  const interaction = useInteraction(() => buildBaseTenScene(activity, level), onAnswer, {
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
    <div data-testid="base-ten">
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        label="Tens zone and ones zone, with towers of ten and single blocks to build with"
        snapCaption={(snap) => (snap.id === TENS_ZONE ? "Tens" : snap.id === ONES_ZONE ? "Ones" : undefined)}
      />
      <DoneButton testId="baseten-done" onClick={interaction.commit} disabled={celebrating} />
    </div>
  );
}
