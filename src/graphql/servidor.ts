import fs from 'fs';
import path from 'path';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import type { RequestHandler } from 'express';

import { crearContexto, type Contexto } from './contexto';
import { crearResolvers } from './resolvers';
import {
  crearFormatError,
  reglasDeValidacion,
  pluginDeCosto,
} from './seguridad';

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
  const esProduccion = entorno === 'production';

  const typeDefs = [leerSdl('schema.graphql')];
  // resetear y sembrar existen SOLO en test: fuera de test ni siquiera validan (CA-21).
  if (esTest) typeDefs.push(leerSdl('schema.test.graphql'));

  return new ApolloServer<Contexto>({
    typeDefs,
    resolvers: crearResolvers({ conMutacionesDeTest: esTest }),
    // Falla 8: rechaza peticiones «simples» (formularios, text/plain) que un
    // sitio ajeno podría disparar. Se suma a verificarCsrf del TP4 (D2).
    csrfPrevention: true,
    // Falla 29 (spec 015): una petición, una operación. Es el valor por defecto
    // de Apollo 4, pero se escribe para que un cambio no lo habilite en silencio.
    allowBatchedHttpRequests: false,
    // Fallas 21–22: nunca enviar el stack, tampoco en desarrollo (D4).
    includeStacktraceInErrorResponses: false,
    // Spec 017: los mensajes dependen del entorno pedido, no del NODE_ENV del proceso.
    formatError: crearFormatError(entorno),
    // Falla 27 (spec 013): límite de profundidad antes de ejecutar.
    validationRules: reglasDeValidacion,
    // Falla 25 (spec 011): en producción nadie descarga el esquema ni abre el
    // Sandbox. Se decide acá, explícitamente, y no por el valor por defecto de
    // Apollo (que mira el NODE_ENV del proceso).
    introspection: !esProduccion,
    plugins: [
      ...(esProduccion ? [ApolloServerPluginLandingPageDisabled()] : []),
      pluginDeCosto,
    ],
  });
}

/**
 * Arranca un servidor para el entorno indicado y devuelve su middleware de
 * Express. Lo usa la app y, en los tests, una app mínima con entorno de
 * producción (spec 011, D2).
 */
export async function crearMiddlewareGraphQL(opciones: OpcionesServidor = {}): Promise<RequestHandler> {
  const servidor = crearServidorGraphQL(opciones);
  await servidor.start();
  return expressMiddleware(servidor, {
    context: async ({ req, res }) => crearContexto(req, res),
  });
}

let arranque: Promise<RequestHandler> | null = null;

/**
 * Arranca el servidor una sola vez y devuelve el middleware de Express.
 * Las peticiones que lleguen mientras arranca esperan la misma promesa (D1).
 */
export function iniciarGraphQL(): Promise<RequestHandler> {
  if (!arranque) arranque = crearMiddlewareGraphQL();
  return arranque;
}
