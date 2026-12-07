import fs from 'fs';
import path from 'path';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import type { RequestHandler } from 'express';

import { crearContexto, type Contexto } from './contexto';
import { crearResolvers } from './resolvers';
import { formatError } from './seguridad';

/**
 * Servidor GraphQL (spec 001).
 *
 * `crearServidorGraphQL()` arma el esquema y la configuración; lo usan la app
 * y el arnés de tests. `iniciarGraphQL()` lo arranca una sola vez y devuelve
 * el middleware de Express que `app.ts` monta en `/graphql`.
 */

export interface OpcionesServidor {
  /** Entorno del esquema. Por defecto, `NODE_ENV`. Solo `test` incluye resetear y sembrar. */
  entorno?: string;
}

function leerSdl(archivo: string): string {
  return fs.readFileSync(path.join(__dirname, archivo), 'utf8');
}

export function crearServidorGraphQL(opciones: OpcionesServidor = {}): ApolloServer<Contexto> {
  const entorno = opciones.entorno ?? process.env.NODE_ENV ?? 'development';
  const esTest = entorno === 'test';

  const typeDefs = [leerSdl('schema.graphql')];
  // resetear y sembrar existen SOLO en test: fuera de test ni siquiera validan (CA-21).
  if (esTest) typeDefs.push(leerSdl('schema.test.graphql'));

  return new ApolloServer<Contexto>({
    typeDefs,
    resolvers: crearResolvers({ conMutacionesDeTest: esTest }),
    // Falla 8: rechaza peticiones «simples» (formularios, text/plain) que un
    // sitio ajeno podría disparar. Se suma a verificarCsrf del TP4 (D2).
    csrfPrevention: true,
    // Fallas 21–22: nunca enviar el stack, tampoco en desarrollo (D4).
    includeStacktraceInErrorResponses: false,
    formatError,
  });
}

let arranque: Promise<RequestHandler> | null = null;

/**
 * Arranca el servidor una sola vez y devuelve el middleware de Express.
 * Las peticiones que lleguen mientras arranca esperan la misma promesa (D1).
 */
export function iniciarGraphQL(): Promise<RequestHandler> {
  if (!arranque) {
    arranque = (async () => {
      const servidor = crearServidorGraphQL();
      await servidor.start();
      return expressMiddleware(servidor, {
        context: async ({ req }) => crearContexto(req),
      });
    })();
  }
  return arranque;
}
