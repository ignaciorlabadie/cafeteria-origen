import { defineConfig } from 'vitest/config';

/**
 * Configuración de Vitest.
 *
 * - `NODE_ENV=test`: la app usa una base PGlite en memoria (sin Docker).
 * - Un archivo a la vez y cada uno aislado: el rate limiting y la base en
 *   memoria son estado del módulo, y no se deben compartir entre archivos.
 * - Timeout amplio: bcrypt con 12 rondas tarda en máquinas lentas.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
    env: { NODE_ENV: 'test' },
    pool: 'forks',
    isolate: true,
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
