import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Tests that render declare `// @vitest-environment jsdom`.
export default defineConfig({
  plugins: [react()],
  test: { globals: true, environment: "node", setupFiles: ["./tests/setup.ts"], include: ["tests/**/*.test.{ts,tsx}"] },
});
