import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/{workspace,public-marketing}.spec.js',
  use: {
    baseURL: 'http://127.0.0.1:3100',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    {
      command: 'npm run start -- --hostname 127.0.0.1 --port 3100',
      url: 'http://127.0.0.1:3100/',
      env: { RESUME_SERVICE_URL: 'http://127.0.0.1:8011' },
    },
    {
      command: 'cd ../../services/resume-enhancer && .venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8011',
      url: 'http://127.0.0.1:8011/openapi.json',
    },
  ],
})
