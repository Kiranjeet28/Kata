import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.pw.ts',
  outputDir: '../node_modules/.cache/kata-playwright',
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.KATA_PLAYWRIGHT_CHANNEL,
  },
})
