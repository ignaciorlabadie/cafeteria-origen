import { unwrapResolverError } from '@apollo/server/errors';
import type { GraphQLFormattedError } from 'graphql';

import { CODIGOS_ESPERADOS } from './errores';

/**
 * Seguridad de la API GraphQL.
 *
 * Spec 001: `formatError` (fallas 21–22, exposición de información).
 * Las specs 011 a 018 agregan acá los límites de profundidad, costo, alias,
 * batching y tamaño, y el cierre de introspección y sugerencias.
 */

/**
 * Códigos que pueden llegar al cliente tal cual: los errores esperados de la
 * API y los errores de la propia petición GraphQL (sintaxis, validación,
 * petición mal formada). Es una lista blanca: cualquier otro código se oculta.
 */
const CODIGOS_PUBLICOS = new Set<string>([
  ...CODIGOS_ESPERADOS,
  'GRAPHQL_PARSE_FAILED',
  'GRAPHQL_VALIDATION_FAILED',
  'BAD_REQUEST',
]);

const MENSAJE_INTERNO = 'Error interno del servidor.';

/**
 * Formatea cada error antes de enviarlo (spec 001, D4).
 *
 * - Error esperado: se envía su mensaje y su código, sin stack ni detalles.
 * - Cualquier otro (excepción, error de la base, bug): se registra completo
 *   en el log del servidor y el cliente recibe un mensaje genérico con
 *   `INTERNAL_SERVER_ERROR`. Nunca viaja stack trace, SQL ni rutas internas.
 */
export function formatError(formateado: GraphQLFormattedError, error: unknown): GraphQLFormattedError {
  const codigo = formateado.extensions?.code;
  const { locations, path } = formateado;

  if (typeof codigo === 'string' && CODIGOS_PUBLICOS.has(codigo)) {
    return {
      message: formateado.message,
      ...(locations ? { locations } : {}),
      ...(path ? { path } : {}),
      extensions: { code: codigo },
    };
  }

  console.error('[graphql] error inesperado:', unwrapResolverError(error));

  return {
    message: MENSAJE_INTERNO,
    ...(locations ? { locations } : {}),
    ...(path ? { path } : {}),
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
  };
}
