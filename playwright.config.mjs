import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { executablePath: process.env.CHROMIUM }, // an already installed browser, if there is one
  },
  projects: [
    // What a visitor does and sees. bddgen turns the scenarios into tests, in .features-gen
    { name: 'scenarios', testDir: defineBddConfig({ featuresRoot: 'tests/features' }) },
    // Rules that every page and file has to follow.
    { name: 'every page', testDir: 'tests', testMatch: '*.spec.mjs' },
  ],
  webServer: { command: 'node tests/server.mjs 4173', port: 4173, reuseExistingServer: !process.env.CI },
});
