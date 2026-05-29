import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer, type Grade } from "./kernel";
import { getRenderer } from "./registry";

export interface ActivityPlayerProps {
  activity: Activity;
  reducedMotion: boolean;
  /** Called once the child answers correctly, with the winning grade. */
  onComplete: (grade: Grade) => void;
}

type Feedback = "none" | "correct" | "retry";

/**
 * Mounts the registered renderer for `activity`, grades committed answers via the
 * interaction kernel, shows encouraging color+icon feedback (never color alone,
 * never a buzzer — spec §11), and reports completion on the first correct answer.
 * Wrong answers show "not yet" and let the child retry (no auto-solve — spec §8).
 */
export function ActivityPlayer({ activity, reducedMotion, onComplete }: ActivityPlayerProps) {
  const [feedback, setFeedback] = useState<Feedback>("none");
  const Renderer = getRenderer(activity.type);

  const handleAnswer = useCallback(
    (answer: Answer) => {
      const grade = gradeAnswer(activity, answer);
      if (grade.correct) {
        setFeedback("correct");
        onComplete(grade);
      } else {
        setFeedback("retry");
      }
    },
    [activity, onComplete],
  );

  if (!Renderer) {
    // Safe fallback for an unregistered activity type (spec §17).
    return (
      <div role="alert" data-testid="renderer-missing">
        This activity isn’t ready yet.
      </div>
    );
  }

  return (
    <section aria-label="activity" data-cpa={activity.cpa}>
      <Renderer activity={activity} reducedMotion={reducedMotion} onAnswer={handleAnswer} />
      {feedback === "correct" && (
        <p role="status" data-feedback="correct" style={{ color: "var(--color-correct)" }}>
          <span aria-hidden="true">✓ </span>Yes! You did it.
        </p>
      )}
      {feedback === "retry" && (
        <p role="status" data-feedback="retry" style={{ color: "var(--color-retry)" }}>
          <span aria-hidden="true">↻ </span>Not yet — try again.
        </p>
      )}
    </section>
  );
}
