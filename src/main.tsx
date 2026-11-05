import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { isNativeApp } from "./native";
import "./index.css";

// The browser gets the auto-updating service worker for offline play. The native app bundles every
// file (and iOS WKWebView runs no service worker on Capacitor's scheme), so it runs its own start-up.
if (isNativeApp()) void import("./nativeShell").then((shell) => shell.startNativeShell());
else registerSW({ immediate: true });

const root = createRoot(document.getElementById("root")!);
if (__PROBE__ && new URLSearchParams(location.search).has("probe")) {
  // The kind probe (contract wave-1b.md E23): any item, at any tier, fresh, after a miss or with Newton's
  // offer, in the play screen a child sees. Only the MATHLINGS_PROBE=1 build has it; in the shipped build
  // `__PROBE__` is false, and this branch and its chunk are dropped (`shell/entry.test.ts`).
  const ProbeView = lazy(() => import("../shell/probe/ProbeView"));
  root.render(
    <StrictMode>
      <Suspense fallback={null}>
        <ProbeView />
      </Suspense>
    </StrictMode>,
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
