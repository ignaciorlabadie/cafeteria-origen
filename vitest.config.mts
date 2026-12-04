import { defineConfig } from 'vitest/config';

/**
 * `npm test` corre sin Docker: PGlite levanta PostgreSQL en WASM dentro del
 * proceso y aplica el mismo DDL que `docker/initdb/01-esquema.sql`.
 *
 * `fileParallelism: false` evita que dos archivos de test compartan el mismo
 * estado (rate limiting, sesiones en memoria y la base en memoria).
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    pool: 'forks',
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 180_000,
    env: {
      NODE_ENV: 'test',
      DB_DRIVER: 'pglite',
      SESSION_SECRET: 'secreto-de-test-solo-para-vitest',
      // Semillas fijas: evita contraseñas aleatorias y logs en cada corrida.
      SEED_ADMIN_PASSWORD: 'admin-test',
      SEED_VALENTINA_PASSWORD: 'valentina-test',
      SEED_BARISTA_PASSWORD: 'barista-test',
      SEED_MOZO_PASSWORD: 'mozo-test',
      SEED_CLIENTE_PASSWORD: 'cliente-test',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/public/**', 'src/graphql/generated/**'],
    },
  },
});
