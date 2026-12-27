import { defineConfig } from "vitest/config";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "tarsya-test-"));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "src/test/empty.ts"),
    },
  },
  test: { include: ["src/**/*.test.ts"], env: { TARSYA_DATA_DIR: dataDir } },
});
