import fs from 'fs';
import path from 'path';
import { PGlite, types } from '@electric-sql/pglite';
import type { QueryResultRow } from 'pg';

import * as db from '../../src/db';

/**
 * Base de datos de test: PGlite (PostgreSQL compilado a WebAssembly) en
 * memoria. Vitest corre este archivo antes de cada archivo de tests, así que
 * cada uno arranca con una base limpia creada desde el mismo esquema que usa
 * Docker. No hace falta levantar ningún contenedor.
 */

const ESQUEMA = path.join(__dirname, '..', '..', 'docker', 'initdb', '01-esquema.sql');

async function crearDriverPGlite(): Promise<db.Driver> {
  // Mismos tipos que devuelve `pg`: NUMERIC y BIGINT (COUNT, SUM) llegan como
  // texto. Sin esto, PGlite los convierte a número y los tests dejarían de
  // reflejar lo que pasa con la base real.
  const comoTexto = (valor: string): string => valor;
  const base = new PGlite({
    parsers: { [types.NUMERIC]: comoTexto, [types.INT8]: comoTexto },
  });

  await base.exec(fs.readFileSync(ESQUEMA, 'utf8'));

  // Falla 24 (mínimos privilegios): igual que docker/initdb/02-usuario-aplicacion.sql,
  // la app no opera como superusuario sino como `origen_app`, que solo puede
  // leer y escribir datos. PGlite tiene una única sesión, así que se cambia de
  // rol en ella.
  await base.exec(`
    CREATE ROLE origen_app NOSUPERUSER NOCREATEDB NOCREATEROLE;
    GRANT USAGE ON SCHEMA public TO origen_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO origen_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO origen_app;
    SET ROLE origen_app;
  `);

  return {
    async query<T extends QueryResultRow>(text: string, params: unknown[]) {
      const { rows, affectedRows } = await base.query<T>(text, params);
      return { rows, rowCount: affectedRows ?? rows.length };
    },
    cerrar: () => base.close(),
  };
}

db.usarDriver(crearDriverPGlite());
