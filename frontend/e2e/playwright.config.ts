import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.pw.ts',
  outputDir: '../node_modules/.cache/kata-playwright',
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.KATA_PLAYWRIGHT_CHANNEL,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host localhost --strictPort',
    url: 'http://localhost:5173',
    env: { VITE_API_BASE_URL: '/api' },
    reuseExistingServer: !process.env.CI,
  },
})
