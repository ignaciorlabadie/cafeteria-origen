import { defineConfig, devices } from '@playwright/test';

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
        SEED_ADMIN_PASSWORD: 'e2e-admin-2026',
        SEED_VALENTINA_PASSWORD: 'e2e-valentina-2026',
        SEED_BARISTA_PASSWORD: 'e2e-barista-2026',
        SEED_MOZO_PASSWORD: 'e2e-mozo-2026',
        SEED_CLIENTE_PASSWORD: 'e2e-cliente-2026',
      },
      timeout: 120_000,
    },
  ],
});
