// Publishes a family-test build of the web app (installable on iPhone and Android with "Add to Home
// Screen") on a Firebase Hosting preview channel. A preview channel has an unguessable URL and expires
// on its own, so the test build is not a public launch. The Android APK is not uploaded here: Firebase's
// free Spark plan rejects executable files (HTTP 400), so the APK is shared separately
// (see docs/deployment/family-test.md).
//
// Inputs:  dist/ from `vite build`.
// Effect:  removes any stale dist/download/ folder, then deploys dist/ to the "family" channel of the
//          lundeen-labs-mathlings Firebase project for 30 days.
// Output:  the channel URL, printed by the Firebase CLI.
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");                                  // the repository root
const dist = resolve(root, "dist");                                                      // the built web app

if (!existsSync(resolve(dist, "index.html"))) {                                          // a deploy needs a fresh web build
  throw new Error("dist/index.html is missing: run `npm run build` first");               // fail loudly instead of deploying nothing
}
rmSync(resolve(dist, "download"), { recursive: true, force: true });                     // an APK left in dist/ would make the deploy fail

execFileSync(                                                                            // run the Firebase CLI and stream its output
  "firebase",                                                                            // the CLI installed globally with npm
  ["hosting:channel:deploy", "family", "--expires", "30d", "--project", "lundeen-labs-mathlings"], // private 30-day channel
  { cwd: root, stdio: "inherit", shell: process.platform === "win32" },                  // Windows needs a shell to find firebase.cmd
);
