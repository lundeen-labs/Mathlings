import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { AUDIO_FEATURE_ENABLED } from "./core/constants";
import { narrationWorkbox } from "./scripts/narration/workbox";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // Narration sprite caching follows the audio kill switch (see the module).
      workbox: narrationWorkbox(AUDIO_FEATURE_ENABLED),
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
