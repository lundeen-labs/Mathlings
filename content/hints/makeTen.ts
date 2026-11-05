import type { ActivityOf, HintStep } from "../../core/types";
import { anotherWay, numberKey } from "../../player/kernel";
import { isAre, range, rung, type ResolvedHint } from "./shared";

type MakeTen = ActivityOf<"make_ten">;

/** The make-ten family's four-rung ladder: Make Ten, Under the Leaf or Coconut Spill. */
export function makeTenHints(activity: MakeTen): Record<HintStep, ResolvedHint> {
  if (activity.variant === "hidden") return underTheLeaf(activity.whole ?? 10, activity.addend, numberKey(activity));
  if (activity.variant === "spill") return coconutSpill(activity);
  return makeTen(activity.addend, numberKey(activity));
}

function makeTen(addend: number, complement: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      `${addend} ${isAre(addend)} already there. How many more fill it to ten?`,
      `There ${isAre(addend)} ${addend} already. Fill it all the way to ten.`
    ),
    strategy: rung(
      "strategy",
      "Fill it up to ten, then count the empty spaces you filled.",
      "Fill the empty spaces up to ten, then count how many you added."
    ),
    narrowed: rung(
      "narrowed",
      "Look at the glowing empty spaces. Count them: each one needs one more.",
      "Count the glowing empty spaces. Each needs one more.",
      { highlight: { kind: "pulse-cells", cells: range(addend, 10) } }
    ),
    worked: rung(
      "worked",
      `Watch: ${addend} ${isAre(addend)} filled, so I count the empty spaces — that's ${complement} more to make ten. Now you try.`,
      `${addend} plus ${complement} makes ten. Now you try!`,
      {
        workedExample: {
          steps: [
            `There ${isAre(addend)} already ${addend}.`,
            "Ten spaces hold ten.",
            `Count the empty spaces: there ${isAre(complement)} ${complement}.`,
            `So ${complement} more make${complement === 1 ? "s" : ""} ten.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/** The counts said when counting on from `from` to `to`: "6, 7, 8". */
function countOn(from: number, to: number): string {
  const said: number[] = [];
  for (let n = from + 1; n <= to; n++) said.push(n);
  return said.join(", ");
}

/**
 * Under the Leaf: "8 in all, 5 you can see; how many hide under the leaf?" The strategy is counting on
 * from the part in sight up to the whole. The board words are true of both boards (bananas or dots):
 * "in all", "you can see", "the leaf". Before the worked rung no rung says the hidden part; the whole
 * is never the hidden part, so it may be said.
 */
function underTheLeaf(whole: number, seen: number, hidden: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      `There are ${whole} in all. How many are hiding under the leaf?`,
      `${whole} in all. How many hide under the leaf?`
    ),
    strategy: rung(
      "strategy",
      `Count the ones you can see. Then keep counting on until you reach ${whole}.`,
      `Count the ones you see, then count on to ${whole}.`
    ),
    narrowed: rung(
      "narrowed",
      `Start with the ones you can see. Count on to ${whole}. Put one on the glowing leaf for each count.`,
      `Count on to ${whole}, one on the leaf each time.`,
      { highlight: { kind: "pulse-snap", snapId: "leaf" } }
    ),
    worked: rung(
      "worked",
      `Watch: I can see ${seen}. I count on: ${countOn(seen, whole)}. So ${hidden} ${isAre(hidden)} hiding. Now you try.`,
      `${seen} and ${hidden} make ${whole}. Now you try!`,
      {
        workedExample: {
          steps: [
            `There are ${whole} in all.`,
            `I can see ${seen}.`,
            `Count on to ${whole}: ${countOn(seen, whole)}.`,
            `So ${hidden} ${isAre(hidden)} under the leaf.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * Coconut Spill: "find another way to make 7". The strategy is moving one across and counting both
 * groups; the board words ("groups", "in all") are true of the shells and of the drawn circles. Before
 * the worked rung no rung names a part; the worked rung shows {@link anotherWay}, the split nearest the
 * shown one. For a whole of 4 or more that way is always one coconut moved, so the narrowed rung rings
 * the group it comes from (moving one from the other group can just swap the two, as 2 and 3 to 3 and 2).
 */
function coconutSpill(activity: MakeTen): Record<HintStep, ResolvedHint> {
  const whole = activity.whole ?? 10;
  const [left, right] = anotherWay(activity);
  const moved = Math.abs(left - activity.addend);
  const movedWord = moved === 1 ? "one" : String(moved);
  const giver = left < activity.addend ? "shell-left" : "shell-right"; // the group the worked way takes from
  const from = giver === "shell-left" ? activity.addend : whole - activity.addend; // how many that group holds
  const fromWhich = from > whole - from ? "the bigger group" : from < whole - from ? "the smaller group" : "either group"; // equal groups: either one works
  return {
    nudge: rung(
      "nudge",
      `There are ${whole} in all. Put them in the two groups a new way.`,
      `Split ${whole} into two groups a new way.`
    ),
    // Which group to take from, so the move makes a new way and never the shown split turned around
    // (moving one into the smaller of 2 and 3 makes 3 and 2; wave review, 2026-11-04).
    strategy: rung(
      "strategy",
      `Move ${movedWord} from ${fromWhich} to the other. Then count both groups.`,
      `Move ${movedWord} from ${fromWhich}, then count both groups.`
    ),
    narrowed: rung(
      "narrowed",
      "Take one from the glowing group and move it across. Each group keeps at least one.",
      "Move one from the glowing group.",
      { highlight: { kind: "pulse-snap", snapId: giver } }
    ),
    worked: rung(
      "worked",
      `Watch: I move ${movedWord} across. Now the groups have ${left} and ${right}. That makes ${whole} a new way. Now you try.`,
      `${left} and ${right} make ${whole} too. Now you try!`,
      {
        workedExample: {
          steps: [
            `At the start: ${activity.addend} and ${whole - activity.addend}.`,
            `Move ${movedWord} across.`,
            `Now the groups have ${left} and ${right}.`,
            `${left} and ${right} make ${whole} too.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
