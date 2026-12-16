import { defineConfig, devices } from '@playwright/test';

import { envSemillas } from './e2e/credenciales';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run e2e:servidor',
      url: 'http://localhost:3000/api/salud',
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'test',
        PORT: '3000',
        SESSION_SECRET: 'e2e-solo-para-tests-no-usar-en-produccion',
        ...envSemillas(),
      },
      timeout: 120_000,
    },
  ],
});
