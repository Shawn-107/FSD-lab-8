import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'workflow.spec.js',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5188',
    channel: process.env.LAB8_BROWSER_CHANNEL || 'msedge',
    viewport: { width: 1360, height: 930 }
  },
  webServer: [
    {
      command: 'npm run client -- --port 5188',
      url: 'http://127.0.0.1:5188',
      env: { VITE_LAB8_API_URL: 'http://127.0.0.1:3088/api' },
      reuseExistingServer: false
    },
    {
      command: 'npm start',
      url: 'http://127.0.0.1:3088/api/health',
      env: { LAB8_DB_PATH: ':memory:', LAB8_API_PORT: '3088', LAB8_CLIENT_ORIGIN: 'http://127.0.0.1:5188' },
      reuseExistingServer: false
    }
  ]
});
