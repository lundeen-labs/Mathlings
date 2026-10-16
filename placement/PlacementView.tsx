/**
 * The first-launch warm-up — Pip plays a few items with a new child before the
 * world map, silently. The board is the real registered renderer for each item
 * (the same ten-frame, number line, number pad, blocks and seesaw the child will
 * meet later), but the chrome around it is deliberately NOT the ActivityPlayer's:
 * one answer per item, no hint ladder, no correction, no celebration, no stars.
 * Every answer — right or wrong — gets the same warm acknowledgement and a Next
 * button the child presses when ready (no timer moves them on).
 *
 * The view only reports first-try outcomes up through {@link advancePlacement};
 * what to seed is the shell's job (`onFinish(passedGates)`). "Skip warm-up" is a
 * big button on every screen and seeds nothing.
 */

import { useMemo, useState } from "react";
import type { Activity, SkillId } from "../core/types";
import { getRenderer } from "../player/registry";
import { gradeAnswer, type Answer } from "../player/kernel";
import Companion from "../game/Companion";
import { storyFor } from "../game/story";
import {
  INITIAL_PLACEMENT,
  advancePlacement,
  currentPlacementItem,
  placementPlan,
  warmupAck,
  type PlacementState,
} from "./placement";

export interface PlacementViewProps {
  reducedMotion: boolean;
  calmMode: boolean;
  /** The warm-up ran to its end; `passedGates` is the clean prefix of the gate order. */
  onFinish: (passedGates: SkillId[]) => void;
  /** The grown-up or child chose to skip: placement is done, nothing is seeded. */
  onSkip: () => void;
}

type Stage = "intro" | "item" | "ack" | "end";

const bigButton =
  "flex min-h-14 min-w-44 cursor-pointer items-center justify-center gap-2 rounded-2xl border-3 px-6 text-xl font-black transition-transform duration-100 hover:scale-105 active:translate-y-0.5";
const primaryButton = `${bigButton} border-[#00456b] bg-[#0072B2] text-white`;
const secondaryButton = `${bigButton} border-[#1f2937] bg-white text-[#1f2937]`;

export default function PlacementView({ reducedMotion, calmMode, onFinish, onSkip }: PlacementViewProps) {
  const plan = useMemo(() => placementPlan(), []);
  const [state, setState] = useState<PlacementState>(INITIAL_PLACEMENT);
  const [stage, setStage] = useState<Stage>("intro");
  const [shown, setShown] = useState(0); // items answered so far (rotates the acknowledgement)
  // The item just answered stays on screen (inert) through its acknowledgement, even
  // when that answer ended the warm-up and there is no next item.
  const [answered, setAnswered] = useState<Activity | null>(null);

  const upcoming = currentPlacementItem(state, plan);
  const item = stage === "ack" ? answered : upcoming;
  const Renderer = item ? getRenderer(item.type) : null;

  const onAnswer = (answer: Answer) => {
    if (stage !== "item" || !upcoming) return; // one answer per item; the board is inert after it
    const grade = gradeAnswer(upcoming, answer);
    setAnswered(upcoming);
    setState((s) => advancePlacement(s, grade.correct, plan));
    setStage("ack");
  };

  const next = () => {
    setShown((n) => n + 1);
    setStage(state.done ? "end" : "item");
  };

  const skip = (
    <button type="button" data-testid="placement-skip" onClick={onSkip} className={secondaryButton}>
      <span aria-hidden="true">⏭️</span>
      Skip warm-up
    </button>
  );

  if (stage === "intro") {
    return (
      <section data-testid="placement" aria-label="Warm-up with Pip" className="mx-auto flex max-w-3xl flex-col gap-6">
        <h1 className="m-0 text-3xl font-black">Warm-up with Pip</h1>
        <Companion mood="cheer" pulse={0}>
          <p className="m-0 text-2xl font-black leading-snug">
            Hi, I&apos;m Pip! Let&apos;s play a few warm-up games together. Show me how you do them.
          </p>
        </Companion>
        <div className="flex flex-wrap justify-center gap-4">
          <button type="button" data-testid="placement-start" onClick={() => setStage("item")} className={primaryButton}>
            <span aria-hidden="true">▶</span>
            Let&apos;s play
          </button>
          {skip}
        </div>
      </section>
    );
  }

  if (stage === "end" || !item) {
    return (
      <section data-testid="placement" aria-label="Warm-up with Pip" className="mx-auto flex max-w-3xl flex-col gap-6">
        <h1 className="m-0 text-3xl font-black">Warm-up with Pip</h1>
        <Companion mood="cheer" pulse={shown}>
          <p data-testid="placement-end" className="m-0 text-2xl font-black leading-snug">
            Thanks for playing with me! Let&apos;s go and explore the map.
          </p>
        </Companion>
        <div className="flex justify-center">
          <button
            type="button"
            data-testid="placement-finish"
            onClick={() => onFinish(state.passed)}
            className={primaryButton}
          >
            <span aria-hidden="true">🗺️</span>
            Go to the map
          </button>
        </div>
      </section>
    );
  }

  const story = storyFor(item);
  const acknowledging = stage === "ack";

  return (
    <section data-testid="placement" aria-label="Warm-up with Pip" className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-2xl font-black">Warm-up with Pip</h1>
        {skip}
      </div>

      <Companion mood={acknowledging ? "cheer" : "idle"} pulse={shown}>
        {acknowledging ? (
          <output data-testid="placement-ack" aria-live="polite" className="m-0 block text-2xl font-black leading-snug">
            {warmupAck(shown)}
          </output>
        ) : (
          <p data-testid="story-ask" className="m-0 text-2xl font-black leading-snug">
            <span aria-hidden="true" className="mr-2">
              {story.icon}
            </span>
            {story.ask}
          </p>
        )}
      </Companion>

      {acknowledging && (
        <div className="flex justify-center">
          <button type="button" data-testid="placement-next" onClick={next} className={primaryButton}>
            Next
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      <div
        data-testid="placement-board"
        inert={acknowledging}
        className="rounded-3xl border-3 border-[#56B4E9] bg-white p-4 sm:p-6"
      >
        {Renderer ? (
          <Renderer
            key={item.id}
            activity={item}
            reducedMotion={reducedMotion}
            calmMode={calmMode}
            // Concrete for every probe: the warm-up measures the maths, not whether the
            // child can read a drawing or a bare numeral yet.
            cpaLevel="concrete"
            onAnswer={onAnswer}
          />
        ) : (
          <div role="alert" data-testid="renderer-missing">
            This activity isn’t ready yet.
          </div>
        )}
      </div>
    </section>
  );
}
