import { defineConfig } from '@playwright/test'
const baseURL = process.env.TEST_URL || 'http://127.0.0.1:4174'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  webServer: process.env.TEST_URL
    ? undefined
    : { command: 'node server.js', env: { PORT: '4174' }, url: baseURL },
  use: { baseURL, launchOptions: { executablePath: process.env.BROWSER_PATH } },
  projects: [
    { name: 'wide', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'narrow', use: { viewport: { width: 390, height: 844 } } },
  ],
})
