import path from 'node:path'
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  projects: [
    { name: 'Chromium', testMatch: '**/{authenticated,authentication,career-profile,onboarding-picker}.spec.js' },
    { name: 'Mobile WebKit', testMatch: '**/onboarding-picker.spec.js',
      use: { ...devices['iPhone 13'], browserName: 'webkit', launchOptions: {} } },
  ],
  use: {
    baseURL: 'http://127.0.0.1:3110',
    actionTimeout: 7500,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    {
      command: 'npm run start -- --hostname 127.0.0.1 --port 3110',
      url: 'http://127.0.0.1:3110/',
      env: {
        SUPABASE_URL: 'http://127.0.0.1:8012',
        SUPABASE_PUBLISHABLE_KEY: 'playwright-fixture',
        SUPABASE_GOOGLE_ENABLED: 'true',
        RESUME_SERVICE_URL: 'http://127.0.0.1:8012',
        APP_ORIGIN: 'http://127.0.0.1:3110',
      },
    },
    {
      cwd: path.resolve(process.env.APPLYRIX_TEST_SERVICE_DIR || '../../services/resume-enhancer'),
      command: '.venv/bin/python -m uvicorn test_support.identity:app --host 127.0.0.1 --port 8012',
      url: 'http://127.0.0.1:8012/openapi.json',
      env: {
        APPLYRIX_TEST_IDENTITY: '1',
        DATABASE_URL: process.env.APPLYRIX_BROWSER_DATABASE_URL || process.env.DATABASE_URL,
      },
    },
  ],
})
