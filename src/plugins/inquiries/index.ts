import { definePlugin } from "emdash";

export function createPlugin() {
  return definePlugin({
    id: "medical-inquiries",
    displayName: "询盘管理",
    version: "1.0.0",
    admin: {
      entry: "./src/plugins/inquiries/admin.tsx",
      pages: [{ path: "/inquiries", label: "询盘管理", icon: "mail" }],
    },
  });
}
