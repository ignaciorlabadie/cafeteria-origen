import { Pool, type QueryResultRow } from 'pg';
import config from './config';

/**
 * Acceso a datos.
 *
 * Por defecto se usa PostgreSQL (`pg`), el contenedor `db`. Los tests inyectan
 * otro driver con `usarDriver()`: una base PGlite en memoria
 * (`tests/setup/pglite.ts`), para que `npm test` corra sin Docker.
 *
 * Toda consulta pasa por `query(text, params)`, siempre parametrizada.
 */

/** Resultado de una consulta: lo que usan los servicios. */
export interface Resultado<T> {
  rows: T[];
  rowCount: number | null;
}

/** Lo mínimo que tiene que ofrecer una base para la aplicación. */
export interface Driver {
  query<T extends QueryResultRow>(text: string, params: unknown[]): Promise<Resultado<T>>;
  cerrar(): Promise<void>;
}

function driverPostgres(): Driver {
  const pool = new Pool({
    host: config.db.host,
    port: config.db.port,
    database: config.db.database,
    user: config.db.user,
    password: config.db.password,
    max: 10,
    idleTimeoutMillis: 30000,
  });

  pool.on('error', (err) => {
    console.error('[db] error inesperado en el pool:', err.message);
  });

  return {
    async query<T extends QueryResultRow>(text: string, params: unknown[]) {
      const { rows, rowCount } = await pool.query<T>(text, params);
      return { rows, rowCount };
    },
    cerrar: () => pool.end(),
  };
}

let driver: Promise<Driver> | null = null;

/** Reemplaza la base que usa la aplicación (solo para tests). */
export function usarDriver(nuevo: Driver | Promise<Driver>): void {
  driver = Promise.resolve(nuevo);
}

function obtenerDriver(): Promise<Driver> {
  if (!driver) driver = Promise.resolve(driverPostgres());
  return driver;
}

let consultas = 0;

/**
 * Ejecuta una consulta parametrizada.
 * @param text   Consulta SQL con parámetros `$1, $2, ...`
 * @param params Valores de los parámetros
 *
 * El tipo `T` describe la forma de cada fila: `db.query<Producto>(...)`.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<Resultado<T>> {
  consultas += 1;
  const d = await obtenerDriver();
  return d.query<T>(text, params);
}

/** Cantidad de consultas ejecutadas desde el último reinicio (test de N+1). */
export function consultasEjecutadas(): number {
  return consultas;
}

/** Pone en cero el contador de consultas. */
export function reiniciarContador(): void {
  consultas = 0;
}

/** Cierra la conexión (pool de PostgreSQL o base de test). */
export async function cerrar(): Promise<void> {
  if (!driver) return;
  const d = await driver;
  driver = null;
  await d.cerrar();
}
