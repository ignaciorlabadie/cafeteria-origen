import { unwrapResolverError } from '@apollo/server/errors';
import type { GraphQLFormattedError, ValidationRule } from 'graphql';
import depthLimit from 'graphql-depth-limit';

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

/** Falla 27 (spec 013): niveles de anidamiento permitidos; los campos raíz valen 0. */
export const PROFUNDIDAD_MAXIMA = 6;

/**
 * Reglas que se suman a la validación estándar de GraphQL. Se evalúan antes
 * de ejecutar: una operación que no las cumple no llega a ningún resolver.
 * Las specs 012 (alias) y 014 (costo) agregan las suyas acá.
 */
export const reglasDeValidacion: ValidationRule[] = [depthLimit(PROFUNDIDAD_MAXIMA)];

/**
 * Mensajes de las reglas de validación y de Apollo que se reemplazan por uno
 * fijo en castellano. El original puede incluir el nombre de la operación.
 */
const TRADUCCIONES: ReadonlyArray<{ patron: RegExp; mensaje: string }> = [
  {
    patron: /exceeds maximum operation depth of \d+$/,
    mensaje: `La consulta supera la profundidad máxima permitida (${PROFUNDIDAD_MAXIMA}).`,
  },
];

function traducir(mensaje: string): string {
  return TRADUCCIONES.find((t) => t.patron.test(mensaje))?.mensaje ?? mensaje;
}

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
      message: traducir(formateado.message),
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
