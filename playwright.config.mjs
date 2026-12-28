import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    // npm run evidence keeps a video and a picture of each test in test-results/, slowed down enough to follow
    video: process.env.EVIDENCE ? { mode: 'on', size: { width: 1280, height: 720 }, show: { test: { level: 'step' } } } : 'off',
    screenshot: process.env.EVIDENCE ? { mode: 'on', fullPage: true } : 'off',
    launchOptions: { executablePath: process.env.CHROMIUM, slowMo: process.env.EVIDENCE ? 400 : 0 }, // an already installed browser, if there is one
  },
  projects: [
    // What a visitor does and sees. bddgen turns the scenarios into tests, in .features-gen
    { name: 'scenarios', testDir: defineBddConfig({ featuresRoot: 'tests/features' }) },
    // Rules that every page and file has to follow.
    { name: 'every page', testDir: 'tests', testMatch: '*.spec.mjs' },
  ],
  webServer: { command: 'node tests/server.mjs 4173', port: 4173, reuseExistingServer: !process.env.CI },
});
