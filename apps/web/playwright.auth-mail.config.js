import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/auth-mail.spec.js',
  timeout: 60_000,
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined } },
})
