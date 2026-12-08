import { unwrapResolverError } from '@apollo/server/errors';
import {
  GraphQLError,
  Kind,
  type FragmentDefinitionNode,
  type GraphQLFormattedError,
  type SelectionSetNode,
  type ValidationRule,
} from 'graphql';
import depthLimit from 'graphql-depth-limit';
import type { ErrorRequestHandler } from 'express';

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

/** Falla 26 (spec 012): campos con alias por operación, contando los de los fragmentos. */
export const ALIAS_MAXIMO = 10;

function mensajeDeAlias(maximo: number): string {
  return `La consulta supera la cantidad máxima de alias permitida (${maximo}).`;
}

/**
 * Regla de validación de la spec 012 (D1, D2). Cuenta los campos con alias de
 * cada operación, incluidos los que llegan por fragmentos, que suman cada vez
 * que se usan. El total de cada fragmento se calcula una sola vez: una bomba
 * de fragmentos no se expande, solo se suman números. Un fragmento en ciclo o
 * inexistente cuenta 0, porque esos errores ya los reporta la validación
 * estándar de GraphQL.
 */
export function limiteDeAlias(maximo: number): ValidationRule {
  return (contexto) => ({
    Document: {
      leave(documento) {
        const fragmentos = new Map<string, FragmentDefinitionNode>();
        for (const definicion of documento.definitions) {
          if (definicion.kind === Kind.FRAGMENT_DEFINITION) fragmentos.set(definicion.name.value, definicion);
        }

        const totales = new Map<string, number>();
        const enCalculo = new Set<string>();

        const aliasDeFragmento = (nombre: string): number => {
          const guardado = totales.get(nombre);
          if (guardado !== undefined) return guardado;
          const fragmento = fragmentos.get(nombre);
          if (!fragmento || enCalculo.has(nombre)) return 0;
          enCalculo.add(nombre);
          const total = aliasDe(fragmento.selectionSet);
          enCalculo.delete(nombre);
          totales.set(nombre, total);
          return total;
        };

        const aliasDe = (selecciones: SelectionSetNode): number => {
          let total = 0;
          for (const seleccion of selecciones.selections) {
            if (seleccion.kind === Kind.FIELD) {
              if (seleccion.alias) total += 1;
              if (seleccion.selectionSet) total += aliasDe(seleccion.selectionSet);
            } else if (seleccion.kind === Kind.INLINE_FRAGMENT) {
              total += aliasDe(seleccion.selectionSet);
            } else {
              total += aliasDeFragmento(seleccion.name.value);
            }
          }
          return total;
        };

        for (const definicion of documento.definitions) {
          if (definicion.kind === Kind.OPERATION_DEFINITION && aliasDe(definicion.selectionSet) > maximo) {
            contexto.reportError(new GraphQLError(mensajeDeAlias(maximo), { nodes: definicion }));
          }
        }
      },
    },
  });
}

/**
 * Reglas que se suman a la validación estándar de GraphQL. Se evalúan antes
 * de ejecutar: una operación que no las cumple no llega a ningún resolver.
 * La spec 014 (costo) agrega la suya acá.
 */
export const reglasDeValidacion: ValidationRule[] = [
  depthLimit(PROFUNDIDAD_MAXIMA),
  limiteDeAlias(ALIAS_MAXIMO),
];

/**
 * Mensajes de las reglas de validación y de Apollo que se reemplazan por uno
 * fijo en castellano. El original puede incluir el nombre de la operación.
 */
const TRADUCCIONES: ReadonlyArray<{ patron: RegExp; mensaje: string }> = [
  {
    patron: /exceeds maximum operation depth of \d+$/,
    mensaje: `La consulta supera la profundidad máxima permitida (${PROFUNDIDAD_MAXIMA}).`,
  },
  {
    // Falla 26 (spec 012, D3): el mensaje ya es propio; se lista para que la
    // 017 no lo reemplace por el genérico en producción.
    patron: /^La consulta supera la cantidad máxima de alias permitida \(\d+\)\.$/,
    mensaje: mensajeDeAlias(ALIAS_MAXIMO),
  },
  {
    // Falla 29 (spec 015): lo lanza Apollo cuando el cuerpo es un arreglo.
    patron: /^Operation batching disabled\.$/,
    mensaje: 'No se permite enviar varias operaciones en una misma petición.',
  },
];

/**
 * Códigos de Apollo que son errores del cliente pero no están en la lista
 * blanca: se convierten en `BAD_REQUEST` con un mensaje propio, en lugar de
 * tratarse como error interno (spec 015, CA-5).
 */
const ERRORES_DE_PETICION: Readonly<Record<string, string>> = {
  OPERATION_RESOLUTION_FAILURE:
    'La petición tiene varias operaciones: indicá cuál ejecutar con operationName.',
};

/** Falla 31 (spec 017): mensaje único para validación y sintaxis en producción. */
const MENSAJE_CONSULTA_INVALIDA = 'La consulta no es válida.';
/** Fallas 5–7 (spec 017): mensajes fijos para los errores que repiten la entrada. */
const MENSAJE_VARIABLE_INVALIDA = 'El valor de una variable no es válido.';
const MENSAJE_ARGUMENTO_INVALIDO = 'Un argumento tiene un valor inválido.';

/** Mensajes de graphql 16 que incluyen el valor literal que mandó el cliente. */
const COERCION_DE_LITERALES = /cannot represent|got invalid value|does not exist in "\w+" enum|Expected value of type/;

/**
 * Mensaje que ve el cliente para un error con código público (spec 017, D1).
 * El orden importa: primero los mensajes propios, que se respetan en todos
 * los entornos; después los que repiten la entrada; por último, en
 * producción, cualquier otro error de validación o sintaxis.
 */
function mensajePublico(
  codigo: string,
  formateado: GraphQLFormattedError,
  esProduccion: boolean
): string {
  const { message: mensaje, path } = formateado;

  const propio = TRADUCCIONES.find((t) => t.patron.test(mensaje));
  if (propio) return propio.mensaje;

  // Los errores de coerción de variables los genera Apollo antes de ejecutar
  // y no tienen path; los BAD_USER_INPUT de los resolvers siempre lo tienen.
  if (codigo === 'BAD_USER_INPUT' && !path) return MENSAJE_VARIABLE_INVALIDA;

  if (codigo === 'GRAPHQL_VALIDATION_FAILED' && COERCION_DE_LITERALES.test(mensaje)) {
    return MENSAJE_ARGUMENTO_INVALIDO;
  }

  if (esProduccion && (codigo === 'GRAPHQL_VALIDATION_FAILED' || codigo === 'GRAPHQL_PARSE_FAILED')) {
    return MENSAJE_CONSULTA_INVALIDA;
  }

  return mensaje;
}

type FormatError = (formateado: GraphQLFormattedError, error: unknown) => GraphQLFormattedError;

/**
 * Crea el `formatError` del entorno indicado (spec 001, D4; spec 017).
 *
 * - Error esperado: se envía su mensaje (ver `mensajePublico`) y su código,
 *   sin stack ni detalles.
 * - Cualquier otro (excepción, error de la base, bug): se registra completo
 *   en el log del servidor y el cliente recibe un mensaje genérico con
 *   `INTERNAL_SERVER_ERROR`. Nunca viaja stack trace, SQL ni rutas internas.
 */
export function crearFormatError(entorno: string): FormatError {
  const esProduccion = entorno === 'production';
  return (formateado, error) => formatearError(formateado, error, esProduccion);
}

function formatearError(
  formateado: GraphQLFormattedError,
  error: unknown,
  esProduccion: boolean
): GraphQLFormattedError {
  const codigo = formateado.extensions?.code;
  const { locations, path } = formateado;

  if (typeof codigo === 'string' && codigo in ERRORES_DE_PETICION) {
    return {
      message: ERRORES_DE_PETICION[codigo],
      ...(locations ? { locations } : {}),
      extensions: { code: 'BAD_REQUEST' },
    };
  }

  if (typeof codigo === 'string' && CODIGOS_PUBLICOS.has(codigo)) {
    return {
      message: mensajePublico(codigo, formateado, esProduccion),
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

/** `formatError` del entorno del proceso; lo usan los tests de la 001 (spec 017, D2). */
export const formatError: FormatError = crearFormatError(process.env.NODE_ENV ?? 'development');

/** Falla 32 (spec 018): tamaño máximo del cuerpo de una petición a /graphql. */
export const LIMITE_CUERPO_GRAPHQL = '100kb';

/**
 * Responde 413 en formato GraphQL cuando el parser de /graphql corta un cuerpo
 * demasiado grande (spec 018, D1). Cualquier otro error sigue hacia el
 * manejador de errores de la app.
 */
export const manejarCuerpoGrande: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  const tipo = typeof err === 'object' && err !== null && 'type' in err ? err.type : undefined;
  if (tipo !== 'entity.too.large') {
    next(err);
    return;
  }
  res.status(413).json({
    errors: [
      {
        message: 'La petición supera el tamaño máximo permitido (100 KB).',
        extensions: { code: 'BAD_REQUEST' },
      },
    ],
  });
};
