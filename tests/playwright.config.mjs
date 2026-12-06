import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4321/monika-stitch/',
    trace: 'retain-on-failure',
    launchOptions: process.env.E2E_BROWSER_PATH
      ? { executablePath: process.env.E2E_BROWSER_PATH } : {},
  },
  projects: [
    { name: 'Desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'Handy', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    cwd: '..',
    command: 'npm run preview -- --host 127.0.0.1 --port 4321' +
      (process.env.PUBLIC_CHECKOUT_DEMO === 'true' ? ' --outDir checkout-test-dist' : ''),
    url: 'http://127.0.0.1:4321/monika-stitch/',
    reuseExistingServer: false,
  },
});
