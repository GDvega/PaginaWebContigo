import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e', timeout: 45000, expect: { timeout: 10000 },
  fullyParallel: false, workers: 1, retries: 0,
  outputDir: '../output/final-2026-12-01/test-results',
  reporter: [['list'], ['html', { outputFolder: '../output/final-2026-12-01/playwright-report', open: 'never' }], ['json', { outputFile: '../output/final-2026-12-01/results.json' }]],
  use: { baseURL: process.env.CONTIGO_TEST_URL || 'http://127.0.0.1:3001', locale: 'es-PE', timezoneId: 'America/Lima', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { channel: 'chrome', viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
    { name: 'tablet', use: { channel: 'chrome', viewport: { width: 820, height: 1180 }, hasTouch: true } },
  ],
});
