/**
 * Configures Git to use the repository's versioned `.githooks/` directory (`core.hooksPath = .githooks`).
 * Skips cleanly in CI environments or non-git checkouts.
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function configureHooks(root) {
  if (process.env.CI) return "skipped-ci";
  if (!existsSync(resolve(root, ".git")) || !existsSync(resolve(root, ".githooks"))) return "skipped-no-git";
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { cwd: root, stdio: "inherit" });
  return "configured";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const here = dirname(fileURLToPath(import.meta.url));
  const status = configureHooks(resolve(here, ".."));
  if (status === "configured") console.log("[hooks] Configured git core.hooksPath -> .githooks");
}
