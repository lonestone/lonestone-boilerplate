import { defineConfig } from 'vite-plus'

export default defineConfig({
  // `vp pack` bundles the CLI into dist/bin.mjs. Runtime dependencies stay external.
  pack: {
    entry: ['src/bin.ts'],
    platform: 'node',
    sourcemap: true,
  },
  test: {
    include: ['src/**/*.spec.ts'],
    setupFiles: ['src/vitest.setup.ts'],
    testTimeout: 30_000,
  },
})
