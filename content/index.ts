import type { Activity } from "../core/types";
import { activitySchema } from "./schema";
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
} from "./generators";

export const CONTENT: Activity[] = [
  ...tenFrameBuildItems(),
  ...makeTenItems(),
  ...factRecallItems(),
  ...baseTenItems(),
  ...balanceEquationItems(),
];

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    activitySchema.parse(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
  }
}
