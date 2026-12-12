import { defineConfig, mergeConfig } from 'vitest/config'
import { testApiUrl } from './tests/fixtures.ts'
import viteConfig from './vite.config.ts'

export default defineConfig((env) => mergeConfig(viteConfig(env), {
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: new URL(testApiUrl).origin } },
    globals: false,
    testTimeout: 10_000,
    setupFiles: ['./tests/setup.ts'],
    env: { VITE_API_BASE_URL: testApiUrl },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/**/*.d.ts', 'src/types/**'],
      reporter: ['text-summary', 'html', 'lcov'],
      reportsDirectory: 'node_modules/.cache/kata-coverage',
      thresholds: { branches: 75, functions: 90, lines: 90, statements: 85 },
    },
  },
}))
