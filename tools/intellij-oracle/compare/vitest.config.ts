import { defineConfig } from 'vitest/config';

// Compares the editor with IntelliJ's answers (out-*.json in ORACLE_DIR). Run from the repo root:
//   ORACLE_DIR=<folder> npx vitest run --config tools/intellij-oracle/compare/vitest.config.ts
export default defineConfig({
  test: {
    root: '.',
    include: ['tools/intellij-oracle/compare/*.test.ts'],
    testTimeout: 600_000,
  },
});
