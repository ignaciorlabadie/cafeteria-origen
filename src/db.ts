import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { PGlite } from '@electric-sql/pglite';

import config from './config';

/**
 * Capa de acceso a datos con dos motores:
 *
 * - `pg`     PostgreSQL 16 (desarrollo, E2E y producción).
 * - `pglite` PostgreSQL compilado a WASM, en memoria (Vitest, sin Docker).
 *
 * Los servicios sólo conocen `query()`, así que el dominio no cambia según el
 * motor. El contador de consultas existe para probar que DataLoader evita el
 * problema N+1.
 */

export interface ResultadoConsulta<T> {
  rows: T[];
  rowCount: number;
}

interface Driver {
  consultar<T>(texto: string, params: unknown[]): Promise<ResultadoConsulta<T>>;
  ejecutar(texto: string): Promise<void>;
  cerrar(): Promise<void>;
}

let consultasEjecutadas = 0;

/** Cantidad de consultas SQL ejecutadas desde el último reinicio del contador. */
export function contarConsultas(): number {
  return consultasEjecutadas;
}

/** Reinicia el contador (se usa alrededor de una operación para medir N+1). */
export function reiniciarContador(): void {
  consultasEjecutadas = 0;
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
    async consultar<T>(texto: string, params: unknown[]): Promise<ResultadoConsulta<T>> {
      const resultado = await pool.query(texto, params);
      return { rows: resultado.rows as T[], rowCount: resultado.rowCount ?? 0 };
    },
    async ejecutar(texto: string): Promise<void> {
      await pool.query(texto);
    },
    async cerrar(): Promise<void> {
      await pool.end();
    },
  };
}

function driverPglite(): Driver {
  const pglite = new PGlite();

  return {
    async consultar<T>(texto: string, params: unknown[]): Promise<ResultadoConsulta<T>> {
      const resultado = await pglite.query<T>(texto, params);
      return { rows: resultado.rows, rowCount: resultado.affectedRows ?? 0 };
    },
    async ejecutar(texto: string): Promise<void> {
      await pglite.exec(texto);
    },
    async cerrar(): Promise<void> {
      await pglite.close();
    },
  };
}

const driver: Driver = config.db.driver === 'pglite' ? driverPglite() : driverPostgres();

let esquemaListo = false;

/**
 * Con PGlite la base arranca vacía, así que se ejecuta el mismo DDL que usa
 * PostgreSQL en Docker (`docker/initdb/01-esquema.sql`). Es idempotente y no
 * hace nada cuando el motor es `pg`, donde el esquema ya lo creó initdb.
 */
export async function prepararEsquema(): Promise<void> {
  if (config.db.driver !== 'pglite' || esquemaListo) return;
  const archivo = path.join(__dirname, '..', 'docker', 'initdb', '01-esquema.sql');
  await driver.ejecutar(fs.readFileSync(archivo, 'utf8'));
  // PGlite conecta como `postgres` (superusuario). Para que los tests de
  // seguridad midan el mismo modelo de privilegios que Docker, se crea el rol
  // de aplicación, se le dan los mismos grants y se cambia la sesión a él.
  await driver.ejecutar(`
    CREATE ROLE origen_app NOLOGIN;
    GRANT USAGE ON SCHEMA public TO origen_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO origen_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO origen_app;
    SET ROLE origen_app;
  `);
  esquemaListo = true;
}

/**
 * Ejecuta una consulta y devuelve `{ rows, rowCount }`.
 *
 * @param texto  Consulta SQL parametrizada ($1, $2, ...). Nunca concatenar
 *               entrada del usuario.
 * @param params Valores de los parámetros.
 */
export async function query<T = Record<string, unknown>>(
  texto: string,
  params: unknown[] = []
): Promise<ResultadoConsulta<T>> {
  consultasEjecutadas += 1;
  return driver.consultar<T>(texto, params);
}

/** Cierra el pool o la instancia de PGlite (final de los tests y del proceso). */
export async function cerrar(): Promise<void> {
  await driver.cerrar();
}
