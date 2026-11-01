import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { isNativeApp } from "./native";
import "./index.css";

// The browser gets the auto-updating service worker for offline play. The native app bundles every
// file (and iOS WKWebView runs no service worker on Capacitor's scheme), so it runs its own start-up.
if (isNativeApp()) void import("./nativeShell").then((shell) => shell.startNativeShell());
else registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
