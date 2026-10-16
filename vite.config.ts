import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * The Content-Security-Policy the shipped app runs under. `connect-src 'self'` is the
 * technical form of "no network calls to anyone else", and nothing outside the app's own
 * origin may load a script, font, image or frame. `style-src` keeps 'unsafe-inline' because
 * React writes inline `style` attributes on every game piece.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self' blob: data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

/**
 * Injects the policy as a `<meta http-equiv>` tag into the built index.html, straight after
 * the charset declaration so it is in force before the first script or stylesheet request.
 * Build only: the dev server is exempt because Vite's React refresh preamble is an inline script.
 */
function contentSecurityPolicy(): Plugin {
  const tag = `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`;
  return {
    name: "mathlings-content-security-policy",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const charset = /<meta charset="[^"]*"\s*\/?>/i;
        if (!charset.test(html)) throw new Error("index.html needs a <meta charset> for the CSP tag to follow");
        return html.replace(charset, (match) => `${match}
    ${tag}`);
      },
    },
  };
}

export default defineConfig({
  plugins: [
    contentSecurityPolicy(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        // The default globs (app shell) plus the Kokoro narration sprite and its
        // manifest, so narration plays offline. Both encodings are listed because
        // the browser, not the service worker, picks which one it can decode; the
        // WebM is ~38 MiB and the MP3 ~55 MiB, over workbox's 2 MiB default cap.
        globPatterns: ["**/*.{js,css,html}", "audio/narration.{json,webm,mp3}"],
        maximumFileSizeToCacheInBytes: 64 * 1024 * 1024,
      },
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "a11y/fonts/atkinson-regular.woff2"],
      manifest: {
        name: "Mathlings",
        short_name: "Mathlings",
        description: "Interactive K-2 math manipulatives and learning app",
        theme_color: "#fbf9f4",
        background_color: "#fbf9f4",
        display: "standalone",
        orientation: "landscape",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "mathlings-icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "mathlings-icon-512.png",
            sizes: "512x512",
            type: "image/png"
          },
          {
            src: "mathlings-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable"
          }
        ]
      }
    })
  ],
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", "dist/**", "e2e/**"],
  },
});
