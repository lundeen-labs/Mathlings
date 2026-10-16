import type { Activity } from "../core/types";
import { initBkt, isMastered, updateBkt } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";

/**
 * Would recording this answer master one of the activity's skills? True when a skill is below the
 * mastery threshold now and the same BKT update the session applies (`updateBkt(state, correct)`)
 * would carry it to or over the threshold.
 *
 * A read-only preview for the celebration: the activity screen shows the big celebration (confetti
 * and Journey the Butterfly) during the beat, while the session still records the answer and
 * awards the reward after the beat exactly as before. Nothing here writes the model.
 */
export function wouldMaster(activity: Activity, mastery: Readonly<MasteryState>, correct: boolean): boolean {
  if (!correct) return false;
  return activity.skills.some((skill) => {
    const before = mastery[skill] ?? initBkt();
    return !isMastered(before) && isMastered(updateBkt(before, true));
  });
}
