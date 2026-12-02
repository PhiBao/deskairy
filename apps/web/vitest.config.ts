import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: { environment: "node", include: ["test/**/*.test.ts"] },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "@workspace/core": fileURLToPath(new URL("../../packages/core/src", import.meta.url)),
      "@workspace/sources": fileURLToPath(new URL("../../packages/sources/src", import.meta.url)),
      "@workspace/verify": fileURLToPath(new URL("../../packages/verify/src", import.meta.url)),
    },
  },
});
