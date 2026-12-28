import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { executablePath: process.env.CHROMIUM }, // an already installed browser, if there is one
  },
  webServer: { command: 'node tests/server.mjs 4173', port: 4173, reuseExistingServer: !process.env.CI },
});
