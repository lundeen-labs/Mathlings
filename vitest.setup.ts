import "@testing-library/jest-dom/vitest";

// Default matchMedia stub (jsdom/happy-dom don't implement it). Individual tests
// override window.matchMedia to drive prefers-reduced-motion / calm-mode behavior.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
