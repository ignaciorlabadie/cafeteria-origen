import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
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
      // Servidor E2E de la raíz (NODE_ENV=test, PGlite en memoria)
      command: 'npm run e2e:servidor',
      cwd: '..',
      url: 'http://localhost:3000/api/salud',
      reuseExistingServer: false,
      env: {
        ...(process.env as Record<string, string>),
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
    {
      // Build de producción (spec 022, CA-10): en `npm run dev`, StrictMode
      // ejecuta cada efecto dos veces y la carga haría dos MenuProductos.
      // `vite preview` hereda `server.proxy`, así que /graphql va a :3000.
      // No se reutiliza un servidor abierto: podría ser el de desarrollo.
      command: 'npm run build && npx vite preview --port 5173 --strictPort',
      cwd: '.',
      url: 'http://localhost:5173/',
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
