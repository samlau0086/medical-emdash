import { defineConfig } from "@cloudflare/config/public";

export default defineConfig({
  worker: {
    name: "mingan-health",
    compatibilityDate: "2026-12-08",
    compatibilityFlags: ["nodejs_compat"],
    assets: {},
    env: {
      DB: { type: "d1", name: "mingan-health", id: "ce1d20e3-be20-46b8-bc30-8cef4dbac921" },
      MEDIA: { type: "r2", name: "mingan-health-media" },
      SESSION: { type: "kv", id: "572b25833054452f981df29e69c1b042" }
    }
  }
});
