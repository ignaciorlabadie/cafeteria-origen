import { defineConfig } from 'vitest/config';

/**
 * Configuración de Vitest.
 *
 * - `tests/setup/pglite.ts` reemplaza PostgreSQL por PGlite en memoria.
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
    // Base PGlite en memoria en lugar de PostgreSQL: sin Docker.
    setupFiles: ['tests/setup/pglite.ts'],
    pool: 'forks',
    isolate: true,
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
