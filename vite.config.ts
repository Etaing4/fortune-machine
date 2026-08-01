import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    target: "es2020",
    assetsInlineLimit: 8192,
    // Single chunk, no dynamic imports: the preload polyfill would be dead
    // code and its fetch() shows up in network audits.
    modulePreload: { polyfill: false }
  }
});
