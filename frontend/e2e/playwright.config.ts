import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.pw.ts',
  use: {
    baseURL: 'http://localhost:5173',
  },
})
