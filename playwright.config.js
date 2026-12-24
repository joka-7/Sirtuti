import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:8010', locale: 'he-IL', viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', trace: 'retain-on-failure' },
  webServer: { command: 'python3 -m http.server -d web 8010', url: 'http://localhost:8010', reuseExistingServer: false, stdout: 'ignore', stderr: 'ignore' },
});
