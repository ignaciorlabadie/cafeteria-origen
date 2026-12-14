/**
 * Servidor para pruebas E2E con Playwright (spec 022).
 *
 * Solo corre con NODE_ENV=test: si se ejecuta en cualquier otro entorno,
 * termina con código 1 y el mensaje «El servidor E2E solo corre con
 * NODE_ENV=test.» sin abrir el puerto (CA-3).
 *
 * Levanta la app real (src/server.ts, el mismo Express con /graphql,
 * sesión con cookie y CSRF del TP4) con una base PGlite en memoria creada
 * desde docker/initdb/01-esquema.sql (tests/setup/pglite.ts), igual que
 * npm test, sin Docker.
 *
 * Las contraseñas de los usuarios sembrados se fijan por variable de
 * entorno (SEED_*_PASSWORD) solo para este servidor, que nunca corre
 * fuera de NODE_ENV=test.
 */
async function main(): Promise<void> {
  if (process.env.NODE_ENV !== 'test') {
    console.error('El servidor E2E solo corre con NODE_ENV=test.');
    process.exit(1);
  }

  // PGlite en memoria: db.usarDriver(PGlite). Queda puesto antes de inicializarBase().
  await import('../tests/setup/pglite');
  // inicializarBase() + app.listen(config.port)
  await import('../src/server');
}

main().catch((err) => {
  console.error('[origen-e2e] error al arrancar:', (err as Error).message);
  process.exit(1);
});
