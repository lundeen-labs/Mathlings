import type { Activity } from "../core/types";
import type { HintStep } from "./lifecycle";
import { ladderStep } from "./lifecycle";
import { hintsFor, type ResolvedHint } from "../content/hintLibrary";

/**
 * Hint selection — the seam between the lifecycle (which RUNG a child is on, via
 * `ladderStep(missCount)`) and the content library (what each rung SAYS for a
 * given item). Re-exports `ladderStep` so callers route both through one module.
 */
export { ladderStep };
export type { HintStep };
export type { ResolvedHint };

/**
 * Resolve the hint for `activity` at ladder `step`.
 *
 * Future override hook: if an `Activity` ever carries authored `hintOverrides`
 * (per-step copy that should win over the generated ladder), they'd be merged in
 * here. The `Activity` union does not declare that field today, so we read it
 * defensively via a safe cast and ignore it when absent — no `core/types.ts`
 * change is required for this task, and adding the field later only needs this
 * merge to light up.
 */
export function selectHint(activity: Activity, step: HintStep): ResolvedHint {
  const generated = hintsFor(activity)[step];

  // --- override merge point (no-op until Activity.hintOverrides exists) ---
  const overrides = (activity as { hintOverrides?: Partial<Record<HintStep, Partial<ResolvedHint>>> })
    .hintOverrides;
  const override = overrides?.[step];
  if (override) {
    return { ...generated, ...override, step };
  }
  // -----------------------------------------------------------------------

  return generated;
}
