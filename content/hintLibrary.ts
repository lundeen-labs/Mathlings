import type { Activity, Expr, Op, HintStep, HintHighlight } from "../core/types";

// `HintHighlight` is canonical in core/types; re-exported here for the existing
// `ResolvedHint` consumers that import it from this module.
export type { HintHighlight };

/**
 * Graduated hint generation (design spec §8). Every activity yields a full
 * four-rung ladder computed *purely* from its type + numeric params — no random,
 * no state. The lifecycle (`player/lifecycle.ts` -> `ladderStep`) decides WHICH
 * rung a child is on (mapped from miss count, worked only at >= the threshold);
 * this module decides what each rung SAYS for a given item.
 *
 * Ladder contract (spec §8 — "never auto-solve the first miss"):
 *  - nudge:    re-voice the goal + encourage + point at the model. NO answer leak.
 *  - strategy: NAME the strategy, not the answer.
 *  - narrowed: a partial scaffold; may carry a `highlight`. Still not the literal
 *              final commit (unless trivially forced by the item).
 *  - worked:   a fully worked example (`workedExample.steps`) ending in "Now you
 *              try". The ONLY rung allowed to reveal the answer; the lifecycle
 *              gates it behind `WORKED_EXAMPLE_THRESHOLD` so a child always sees
 *              three lighter scaffolds first.
 *
 * Pre-reader requirement: every rung has non-empty `speech` (spoken) AND
 * `caption` (on-screen). `icon` is a glyph paired with text (color+icon, never
 * color alone — spec §11).
 */

export interface ResolvedHint {
  step: HintStep;
  /** Spoken aloud for pre-readers. */
  speech: string;
  /** On-screen text. */
  caption: string;
  /** Glyph paired with the caption (icon + color, never color alone). */
  icon: string;
  highlight?: HintHighlight;
  /** Present ONLY when step === "worked". */
  workedExample?: { steps: string[] };
}

/** Glyphs per rung — escalating from a gentle point to a fully worked example. */
const ICON: Record<HintStep, string> = {
  nudge: "👀",
  strategy: "💡",
  narrowed: "🎯",
  worked: "📝",
};

function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right;
}

function exprText(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`;
}

function opWord(op: Op): string {
  return op === "+" ? "plus" : "minus";
}

/**
 * Build the four-rung ladder for an activity. Each `make*` helper returns the
 * full record; `hintsFor` dispatches on `activity.type` (total over the union —
 * a new variant forces a case here).
 */
export function hintsFor(activity: Activity): Record<HintStep, ResolvedHint> {
  switch (activity.type) {
    case "ten_frame_build":
      return tenFrameBuild(activity.target);
    case "make_ten":
      return makeTen(activity.addend);
    case "number_line_jump":
      return numberLineJump(activity.start, activity.target, activity.step ?? 1);
    case "base_ten_compose":
      return baseTenCompose(activity.value);
    case "compare_quantity":
      return compareQuantity(activity.a, activity.b);
    case "fact_recall":
      return factRecall(activity.fact[0], activity.fact[1], activity.fact[2]);
    case "balance_equation":
      return balanceEquation(activity.left, activity.right, activity.missing);
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

function rung(
  step: HintStep,
  speech: string,
  caption: string,
  extra?: { highlight?: HintHighlight; workedExample?: { steps: string[] } }
): ResolvedHint {
  const hint: ResolvedHint = { step, speech, caption, icon: ICON[step] };
  if (extra?.highlight) hint.highlight = extra.highlight;
  if (extra?.workedExample) hint.workedExample = extra.workedExample;
  return hint;
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i < to; i++) out.push(i);
  return out;
}

function tenFrameBuild(target: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      "Let's fill the ten-frame. Look at how many dots you need.",
      "Look at the ten-frame and the number you need."
    ),
    strategy: rung(
      "strategy",
      "Tap one cell for each dot, filling from the top-left in order.",
      "Tap one cell per dot, left to right, top row first."
    ),
    narrowed: rung(
      "narrowed",
      `You need ${target} dots. Tap that many cells.`,
      `Tap ${target} cells — the glowing ones show where.`,
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: I tap a cell and count one, two, all the way to ${target}. Now you try.`,
      `Filled ${target} cells, counting each one. Now you try!`,
      {
        workedExample: {
          steps: [
            "Start at the top-left cell.",
            `Tap one cell and count: "one".`,
            `Keep tapping and counting until you reach ${target}.`,
            `That makes ${target} dots on the frame.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function makeTen(addend: number): Record<HintStep, ResolvedHint> {
  const complement = 10 - addend;
  return {
    nudge: rung(
      "nudge",
      `${addend} dots are already on the frame. How many more fill it to ten?`,
      `The frame has ${addend}. Fill it all the way to ten.`
    ),
    strategy: rung(
      "strategy",
      "Fill the frame to ten, then count the empty cells you added.",
      "Fill the empty cells up to ten, then count how many you added."
    ),
    narrowed: rung(
      "narrowed",
      `${complement} more cells make ten. Tap the empty ones.`,
      `Tap ${complement} more — the glowing empty cells.`,
      { highlight: { kind: "pulse-cells", cells: range(addend, 10) } }
    ),
    worked: rung(
      "worked",
      `Watch: ${addend} are filled, so I count the empty cells — that's ${complement} more to make ten. Now you try.`,
      `${addend} plus ${complement} makes ten. Now you try!`,
      {
        workedExample: {
          steps: [
            `The frame already has ${addend} dots.`,
            "A full ten-frame holds ten dots.",
            `Count the empty cells: there are ${complement}.`,
            `So ${complement} more dots make ten.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function numberLineJump(start: number, target: number, step: number): Record<HintStep, ResolvedHint> {
  const forward = target >= start;
  const dir = forward ? "on" : "back";
  const distance = Math.abs(target - start);
  // The step field is the whole jump (signed); hints count single ticks, so the
  // worked example walks `distance` ticks — a negative step used to print
  // "Count back: 22" for 15 → 8.
  void step;
  return {
    nudge: rung(
      "nudge",
      `The mascot is at ${start}. Help it hop to the right spot on the number line.`,
      `Start at ${start}. Hop to the target.`
    ),
    strategy: rung(
      "strategy",
      `Start at ${start} and count ${dir}, one tick at a time.`,
      `Start at ${start} and count ${dir} along the ticks.`
    ),
    narrowed: rung(
      "narrowed",
      `Hop from ${start} toward ${target}. The glowing ticks show the path.`,
      `Hop ${dir} from ${start} to ${target} — follow the glowing ticks.`,
      {
        highlight: {
          kind: "pulse-ticks",
          from: Math.min(start, target),
          to: Math.max(start, target),
        },
      }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count ${dir} until I land on ${target}. Now you try.`,
      `Counted ${dir} from ${start} and landed on ${target}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Put your finger on ${start}.`,
            `Count ${dir}, one tick at a time: ${Array.from({ length: distance }, (_, i) => (forward ? start + i + 1 : start - i - 1)).join(", ")}.`,
            `That is ${distance} hop${distance === 1 ? "" : "s"} in all.`,
            `You land on ${target}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function baseTenCompose(value: number): Record<HintStep, ResolvedHint> {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return {
    nudge: rung(
      "nudge",
      `Build the number ${value} using tens and ones.`,
      `Make ${value} with tens and ones.`
    ),
    strategy: rung(
      "strategy",
      "Tens are the long rods. Ones are the single blocks. Use rods first, then singles.",
      "Long rods are tens; single blocks are ones."
    ),
    narrowed: rung(
      "narrowed",
      `You need ${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"}.`,
      `Drag in ${tens} rod${tens === 1 ? "" : "s"} and ${ones} single${ones === 1 ? "" : "s"}.`,
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } }
    ),
    worked: rung(
      "worked",
      `Watch: ${value} is ${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"}. I place ${tens} rod${tens === 1 ? "" : "s"} and ${ones} single block${ones === 1 ? "" : "s"}. Now you try.`,
      `${value} = ${tens} ten${tens === 1 ? "" : "s"} + ${ones} one${ones === 1 ? "" : "s"}. Now you try!`,
      {
        workedExample: {
          steps: [
            `The tens digit of ${value} is ${tens}, so place ${tens} rod${tens === 1 ? "" : "s"}.`,
            `The ones digit is ${ones}, so place ${ones} single block${ones === 1 ? "" : "s"}.`,
            `${tens} ten${tens === 1 ? "" : "s"} is ${tens * 10}, plus ${ones} more is ${value}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function compareQuantity(a: number, b: number): Record<HintStep, ResolvedHint> {
  const winner = a > b ? "the first side" : a < b ? "the second side" : "neither — they're the same";
  return {
    nudge: rung(
      "nudge",
      "Look at both sides. Which one has more?",
      "Which side has more? Or are they the same?"
    ),
    strategy: rung(
      "strategy",
      "Count both sides, then see which number is bigger.",
      "Count each side, then compare the two numbers."
    ),
    narrowed: rung(
      "narrowed",
      "Count the first side, then the second side, and point at the one with more.",
      "Count one side, then the other — tap the bigger pile (or 'same').",
      { highlight: { kind: "pulse-snap", snapId: "compare-sides" } }
    ),
    worked: rung(
      "worked",
      `Watch: the first side has ${a}, the second has ${b}. ${a === b ? "They're the same." : `${Math.max(a, b)} is more than ${Math.min(a, b)}, so ${winner} has more.`} Now you try.`,
      `${a} vs ${b}: ${a === b ? "same" : `${winner} has more`}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the first side: ${a}.`,
            `Count the second side: ${b}.`,
            a === b
              ? `${a} equals ${b}, so they are the same.`
              : `${Math.max(a, b)} is bigger than ${Math.min(a, b)}.`,
            a === b ? "Tap 'same'." : `Tap ${winner}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * Two-digit facts (2.NBT.B.5, reached by the endless ladder once place value is
 * mastered) count on/back by tens then ones — counting on 47 one at a time is
 * neither a strategy a child should practise nor a readable worked example.
 */
function isTwoDigitFact(a: number, b: number): boolean {
  return Math.max(a, b) >= 20 || (a >= 10 && b >= 10);
}

function twoDigitFact(a: number, op: Op, b: number): Record<HintStep, ResolvedHint> {
  const result = op === "+" ? a + b : a - b;
  const word = opWord(op);
  const bTens = Math.floor(b / 10) * 10;
  const bOnes = b % 10;
  const afterTens = op === "+" ? a + bTens : a - bTens;
  const verb = op === "+" ? "add" : "take away";
  const steps =
    bTens > 0
      ? [
          `Start at ${a}.`,
          `${op === "+" ? "Add" : "Take away"} the tens first: ${a} ${op} ${bTens} = ${afterTens}.`,
          bOnes > 0
            ? `Then ${verb} the ones: ${afterTens} ${op} ${bOnes} = ${result}.`
            : `There are no ones to ${verb}, so it stays ${result}.`,
          `So ${a} ${word} ${b} is ${result}.`,
          "Now you try.",
        ]
      : [
          `Start at ${a}.`,
          `${op === "+" ? "Count on" : "Count back"} ${b} ones: ${Array.from({ length: b }, (_, i) => (op === "+" ? a + i + 1 : a - i - 1)).join(", ")}.`,
          `You land on ${result}.`,
          `So ${a} ${word} ${b} is ${result}.`,
          "Now you try.",
        ];
  return {
    nudge: rung(
      "nudge",
      `What is ${a} ${word} ${b}? Think about the tens and the ones.`,
      `What is ${a} ${word} ${b}?`
    ),
    strategy: rung(
      "strategy",
      `Split ${b} into tens and ones. ${op === "+" ? "Add" : "Take away"} the tens first, then the ones.`,
      `Tens first, then ones.`
    ),
    narrowed: rung(
      "narrowed",
      bTens > 0
        ? `${a} ${op} ${bTens} is ${afterTens}. Now ${verb} ${bOnes} more.`
        : `Start at ${a} and ${op === "+" ? "count on" : "count back"} ${b}.`,
      bTens > 0 ? `${a} ${op} ${bTens} = ${afterTens}. Now the ones.` : `Begin at ${a}, ${op === "+" ? "count on" : "count back"} ${b}.`
    ),
    worked: rung(
      "worked",
      `Watch: ${steps.slice(1, 3).join(" ")} Now you try.`,
      `${a} ${op} ${b} = ${result}. Now you try!`,
      { workedExample: { steps } }
    ),
  };
}

function factRecall(a: number, op: Op, b: number): Record<HintStep, ResolvedHint> {
  if (isTwoDigitFact(a, b)) return twoDigitFact(a, op, b);
  const result = op === "+" ? a + b : a - b;
  const bigger = Math.max(a, b);
  const smaller = Math.min(a, b);
  const word = opWord(op);
  const strategy =
    op === "+"
      ? "Start at the bigger number and count on."
      : "Start at the bigger number and count back.";
  const strategySpeech =
    op === "+"
      ? `Start at the bigger number, ${bigger}, and count on.`
      : `Start at ${a} and count back ${b}.`;
  return {
    nudge: rung(
      "nudge",
      `What is ${a} ${word} ${b}? Think it through — you've got this.`,
      `What is ${a} ${word} ${b}?`
    ),
    strategy: rung("strategy", strategySpeech, strategy),
    narrowed:
      op === "+"
        ? rung(
            "narrowed",
            `Start at ${bigger} and count on ${smaller} more.`,
            `Begin at ${bigger}, then count on ${smaller}.`
          )
        : rung(
            "narrowed",
            `Start at ${a} and take away ${b}, one at a time.`,
            `Begin at ${a}, count back ${b}.`
          ),
    worked: rung(
      "worked",
      `Watch: ${op === "+" ? `start at ${bigger} and count on ${smaller}` : `start at ${a} and count back ${b}`} — that gives ${result}. Now you try.`,
      `${a} ${op} ${b} = ${result}. Now you try!`,
      {
        workedExample:
          op === "+"
            ? {
                steps: [
                  `Find the bigger number: ${bigger}.`,
                  `Count on ${smaller} more: ${Array.from({ length: smaller }, (_, i) => bigger + i + 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} plus ${b} is ${result}.`,
                  "Now you try.",
                ],
              }
            : {
                steps: [
                  `Start at ${a}.`,
                  `Count back ${b}: ${Array.from({ length: b }, (_, i) => a - i - 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} minus ${b} is ${result}.`,
                  "Now you try.",
                ],
              },
      }
    ),
  };
}

function balanceEquation(
  left: Expr,
  right: Expr,
  missing: "left" | "right"
): Record<HintStep, ResolvedHint> {
  const known = missing === "left" ? right : left;
  const knownVal = evalExpr(known);
  const answer = evalExpr(missing === "left" ? left : right);
  const knownText = exprText(known);
  // Name the side by role, never by value: the missing side's value IS the answer,
  // so "Make 7 equal 7" both leaked it and read as nonsense.
  const missingText = typeof (missing === "left" ? left : right) === "number"
    ? "the empty side"
    : exprText(missing === "left" ? left : right);
  return {
    nudge: rung(
      "nudge",
      "Make both sides of the scale weigh the same.",
      "Balance the scale — both sides equal."
    ),
    strategy: rung(
      "strategy",
      "Find the side you can already count, then make the other side match it.",
      "Count the known side, then match the other side to it."
    ),
    // When the known side is an expression, its value IS the answer, so the
    // narrowed rung scaffolds the computation instead of stating the total.
    narrowed:
      typeof known === "number"
        ? rung(
            "narrowed",
            `One side equals ${knownVal}. The missing side, ${missingText}, must also equal ${knownVal}.`,
            `The other side is ${knownVal}. Make ${missingText} equal ${knownVal}.`,
            { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } }
          )
        : rung(
            "narrowed",
            `First work out ${knownText} — ${known.op === "+" ? `start at ${known.left} and count on ${known.right}` : `start at ${known.left} and count back ${known.right}`}. Then put that many stones on ${missingText}.`,
            `Work out ${knownText} first, then match ${missingText} to it.`,
            { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } }
          ),
    worked: rung(
      "worked",
      `Watch: ${knownText} equals ${knownVal}, so the missing part must make the other side ${knownVal} too — that's ${answer}. Now you try.`,
      `Both sides equal ${knownVal}; the missing part is ${answer}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the known side, ${knownText}: it equals ${knownVal}.`,
            "A balanced scale means both sides are equal.",
            `So the missing side must also equal ${knownVal}.`,
            `That makes the missing part ${answer}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
