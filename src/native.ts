/**
 * Where the app is running. Capacitor's native bridge defines `window.Capacitor` before any page
 * script runs, so this needs no import: the browser build never downloads native code
 * (the native start-up lives in ./nativeShell, loaded only inside the app).
 */
type CapacitorGlobal = { isNativePlatform?: () => boolean };

/** True inside the iOS or Android app shell, false in a browser (including the installed PWA). */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  return (window as Window & { Capacitor?: CapacitorGlobal }).Capacitor?.isNativePlatform?.() === true;
}
