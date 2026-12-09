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

// Sprite extras manifests (game/characters/extras.ts) are fetched for every <Character>. There is no server in
// unit tests, so a request for one answers 404, exactly what an animal with no extras painted yet returns.
// Every other request goes to the real fetch untouched. Tests that need a manifest stub fetch themselves.
if (typeof globalThis.fetch === "function") {
  const realFetch = globalThis.fetch.bind(globalThis); // the environment's fetch
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url; // the requested address
    if (url.endsWith("/extras.json")) return Promise.resolve(new Response("", { status: 404 })); // no extras in tests
    return realFetch(input, init); // anything else as normal
  }) as typeof fetch;
}
