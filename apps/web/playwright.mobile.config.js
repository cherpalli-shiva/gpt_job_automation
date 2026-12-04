import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/public-mobile.spec.js',
  use: {
    ...devices['iPhone 13'],
    baseURL: 'http://127.0.0.1:3120',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3120',
    url: 'http://127.0.0.1:3120/',
  },
})
