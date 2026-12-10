/**
 * Validates commit message headlines against Conventional Commits (used by `.githooks/commit-msg`).
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CONVENTIONAL_RE = /^(feat|fix|chore|docs|refactor|perf|test|build|ci|style|revert)(\([a-z0-9._/-]+\))?!?: .{3,}$/;

/** Returns null when valid, or an explanatory error string when invalid. */
export function validateCommitMessage(rawMessage) {
  const firstLine =
    rawMessage
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 0 && !l.startsWith("#")) ?? "";

  if (!firstLine) return "Commit message is empty.";
  if (firstLine.startsWith("Merge ") || firstLine.startsWith("Revert ")) return null;
  if (CONVENTIONAL_RE.test(firstLine)) return null;
  return `Commit subject '${firstLine}' must match Conventional Commits: <type>(<optional-scope>): <description> (e.g. 'feat(game): add hint ring').`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const msgFile = process.argv[2];
  if (!msgFile) {
    console.error("[commit-msg] Missing commit message file argument.");
    process.exit(2);
  }
  const err = validateCommitMessage(readFileSync(msgFile, "utf8"));
  if (err) {
    console.error(`[commit-msg] ${err}`);
    process.exit(1);
  }
}
