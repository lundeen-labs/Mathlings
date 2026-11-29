import type { Activity } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

/**
 * Coral Garden (Clementine the Clownfish, `place: "coral_garden"`), the Coral Reef's third place:
 *
 * - operations.story_problems_20 (1.OA.1): schools of fish joining and leaving, on the bar model.
 *   All three situation types of each: result unknown, change unknown, and start unknown (kept to
 *   wholes up to 12, where a first-grader can still hold the story in mind). Result-unknown stories
 *   also cross ten (6-10 plus 6-10) to reach "within 20".
 * - operations.add_three (1.OA.2): three small schools to add, in an order that needs no regrouping.
 * - operations.properties (1.OA.3): three schools where two make ten but are not next to each
 *   other (7 + 5 + 3), so the child turns the sum around and makes the ten first.
 *
 * The concrete tier is fish in anemone rooms; larger numbers start at the pictorial bar drawing.
 */
export function gardenItems(): Activity[] {
  const items: Activity[] = [];
  const place = "coral_garden";

  const bar = (action: "join" | "leave", unknown: "result" | "change" | "start", p: number, q: number): Activity => ({
    id: `garden:bar:${action}-${unknown}:${p}-${q}`,
    type: "bar_model",
    parts: [p, q],
    action,
    unknown,
    skills: ["operations.story_problems_20"],
    cpa: p + q <= 10 ? "concrete" : "pictorial",
    place,
    promptAudio: `garden.bar.${action}.${unknown}.${p}.${q}`,
    misconceptionTags: PRODUCIBLE_TAGS.bar_model,
  });
  for (const action of ["join", "leave"] as const) {
    for (let p = 2; p <= 9; p++) {
      for (let q = 2; q <= 5; q++) {
        items.push(bar(action, "result", p, q));
        items.push(bar(action, "change", p, q));
        if (p + q <= 12) items.push(bar(action, "start", p, q));
      }
    }
    // Crossing ten: both schools 6 or more, the whole a teen up to 20.
    for (let p = 6; p <= 10; p++) for (let q = 6; q <= 10; q++) items.push(bar(action, "result", p, q));
  }

  const three = (skill: string, addends: [number, number, number]): Activity => {
    const sum = addends[0] + addends[1] + addends[2];
    return {
      id: `garden:three:${addends.join("-")}`,
      type: "add_three",
      addends,
      skills: [skill],
      cpa: sum <= 12 ? "concrete" : "pictorial",
      place,
      promptAudio: `garden.three.${addends.join(".")}`,
      misconceptionTags: PRODUCIBLE_TAGS.add_three,
    };
  };
  // Adding three small schools, left to right (no two of them make ten).
  for (let a = 2; a <= 6; a++) {
    for (let b = 1; b <= 4; b++) {
      for (let c = 1; c <= 3; c++) {
        if (a + b === 10 || a + c === 10 || b + c === 10) continue;
        items.push(three("operations.add_three", [a, b, c]));
      }
    }
  }
  // Make ten first: the pair that makes ten sits at the two ends, the other school between them.
  for (let x = 1; x <= 9; x++) {
    for (const middle of [2, 4, 5, 6, 8]) {
      const end = 10 - x;
      if (middle === x || middle === end) continue; // keep the ten pair the only pair that makes ten
      items.push(three("operations.properties", [x, middle, end]));
    }
  }
  return items;
}
