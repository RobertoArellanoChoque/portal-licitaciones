import { defineConfig } from 'vitest/config'

// Standalone config: domain tests are pure, so the app's Vite plugins
// (TanStack Start, Nitro, devtools) are intentionally not loaded here.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
