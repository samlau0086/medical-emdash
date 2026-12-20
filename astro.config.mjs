import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1, r2 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";
import { fileURLToPath } from "node:url";

export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  integrations: [
    react(),
    emdash({
      fonts: false,
      plugins: [{
        id: "medical-inquiries",
        displayName: "询盘管理",
        version: "1.0.0",
        entrypoint: fileURLToPath(new URL("./src/plugins/inquiries/index.ts", import.meta.url)).replaceAll("\\", "/"),
        adminEntry: fileURLToPath(new URL("./src/plugins/inquiries/admin.tsx", import.meta.url)).replaceAll("\\", "/"),
        adminPages: [{ path: "/inquiries", label: "询盘管理", icon: "mail" }]
      }],
      database: d1({ binding: "DB", session: "auto", coalesce: true }),
      storage: r2({ binding: "MEDIA" })
    })
  ],
  devToolbar: { enabled: false }
});
