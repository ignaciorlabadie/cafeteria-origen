import fs from 'fs';
import path from 'path';

import { unwrapResolverError } from '@apollo/server/errors';
import type { ApolloServerPlugin } from '@apollo/server';
import { buildSchema } from 'graphql';

import {
  GraphQLError,
  Kind,
  type DocumentNode,
  type FieldNode,
  type FragmentDefinitionNode,
  type GraphQLFormattedError,
  type GraphQLNamedType,
  type GraphQLObjectType,
  type GraphQLSchema,
  type InlineFragmentNode,
  type OperationDefinitionNode,
  type SelectionSetNode,
  type ValidationRule,
} from 'graphql';
import depthLimit from 'graphql-depth-limit';
import {
  valueFromAST,
  GraphQLInt,
  getNamedType,
  getNullableType,
  isListType,
  isLeafType,
  isObjectType,
  isInterfaceType,
} from 'graphql';
import type { ErrorRequestHandler } from 'express';

import { CODIGOS_ESPERADOS } from './errores';

/**
 * Esquema propio del proyecto (mismo realm que las funciones de `graphql`).
 * Se usa en `calcularCosto` para inspeccionar tipos sin conflictos de
 * múltiples instancias de `graphql` (Apollo Server trae la suya propia).
 */
const ESQUEMA_PROYECTO: GraphQLSchema = buildSchema(
  fs.readFileSync(path.join(__dirname, 'schema.graphql'), 'utf8')
);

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

/* ============================== Falla 28: costo ============================== */

/** Costo máximo permitido por operación antes de ejecutar cualquier resolver. */
export const COSTO_MAXIMO = 10000;

/** Valor máximo válido para `limit` en listas paginadas. */
export const LIMIT_MAXIMO = 100;

/** Valor por defecto de `limit` cuando no se indica. */
export const LIMIT_POR_DEFECTO = 50;

/** Tamaño asumido para listas sin `limit` (Pedido.items, reportePorOrigen). */
export const TAMANIO_LISTA_SIN_LIMIT = 20;

/** Mensaje fijo para el error de costo: sin el costo ni la operación (FR-007). */
export const MENSAJE_COSTO = 'La consulta supera el costo máximo permitido (10000).';

/**
 * Obtiene el `n` de una lista: el argumento `limit` acotado a 1-100, o
 * `LIMIT_POR_DEFECTO` (50) si no se indica, o `TAMANIO_LISTA_SIN_LIMIT` (20)
 * si el campo es una lista que no acepta `limit`.
 */
function limiteDeCampo(
  campo: FieldNode,
  tipoPadre: GraphQLNamedType,
  variables: Record<string, unknown>
): number {
  if (!isObjectType(tipoPadre) && !isInterfaceType(tipoPadre)) return TAMANIO_LISTA_SIN_LIMIT;
  const definicion = tipoPadre.getFields()[campo.name.value];
  if (!definicion) return TAMANIO_LISTA_SIN_LIMIT;
  const tipo = getNamedType(definicion.type);
  if (!isListType(getNullableType(definicion.type))) return TAMANIO_LISTA_SIN_LIMIT;

  // ¿El campo acepta `limit` en el SDL? Las que no (Pedido.items, reportePorOrigen)
  // valen 20, no el valor por defecto.
  const aceptaLimite = definicion.args.some((a) => a.name === 'limit');
  if (!aceptaLimite) return TAMANIO_LISTA_SIN_LIMIT;

  const argumento = (campo.arguments ?? []).find((a) => a.name.value === 'limit');
  if (!argumento) return LIMIT_POR_DEFECTO;

  const valor = valueFromAST(argumento.value, GraphQLInt, variables);
  let n = valor === null || valor === undefined ? LIMIT_POR_DEFECTO : Number(valor);
  n = Math.min(Math.max(n, 1), LIMIT_MAXIMO);
  return n;
}

/**
 * Calcula el costo estimado de una selección sobre un tipo padre.
 * Regla de la spec 014:
 *  - campo escalar/enum: 0
 *  - campo objeto: 1 + costo de su selección
 *  - lista con limit: n × (1 + costo de su selección)
 *  - lista sin limit: 20 × (1 + costo de su selección)
 * Los fragmentos con nombre se memorizan por nombre; un fragmento en ciclo o
 * inexistente cuesta 0 (la validación estándar ya reporta esos errores).
 */
function costoDeSeleccion(
  seleccion: SelectionSetNode,
  tipoPadre: GraphQLNamedType,
  variables: Record<string, unknown>,
  fragmentos: Map<string, FragmentDefinitionNode>,
  memoria: Map<string, number>
): number {
  if (!isObjectType(tipoPadre) && !isInterfaceType(tipoPadre)) return 0;
  const campos = tipoPadre.getFields();
  let total = 0;
  for (const campo of seleccion.selections) {
    if (campo.kind === Kind.FIELD) {
      const nombre = campo.name.value;
      if (nombre.startsWith('__')) continue; // introspección: costo 0

      const definicion = campos[nombre];
      if (!definicion) continue; // campo inexistente: la validación estándar lo reporta

      const tipo = getNamedType(definicion.type);
      const esLista = isListType(getNullableType(definicion.type));
      const tieneSeleccion = !!campo.selectionSet && !isLeafType(tipo);
      const hijos =
        tieneSeleccion
          ? costoDeSeleccion(
              campo.selectionSet,
              tipo,
              variables,
              fragmentos,
              memoria
            )
          : 0;

      if (isLeafType(tipo)) {
        continue; // escalar o enum: 0
      }
      if (!esLista) {
        total += 1 + hijos; // objeto
      } else {
        const n = limiteDeCampo(campo, tipoPadre, variables);
        total += n * (1 + hijos); // lista
      }
    } else if (campo.kind === Kind.INLINE_FRAGMENT) {
      const tipoCondicion = campo.typeCondition
        ? (esquemaDeCosto.getType(
            campo.typeCondition.name.value
          ) as GraphQLNamedType | undefined)
        : tipoPadre;
      if (!tipoCondicion) continue;
      total += costoDeSeleccion(
        campo.selectionSet,
        tipoCondicion,
        variables,
        fragmentos,
        memoria
      );
    } else if (campo.kind === Kind.FRAGMENT_SPREAD) {
      const nombre = campo.name.value;
      if (memoria.has(nombre)) {
        total += memoria.get(nombre)!;
        continue;
      }
      const fragmento = fragmentos.get(nombre);
      if (!fragmento) {
        memoria.set(nombre, 0);
        continue; // ciclo o inexistente: 0
      }
      const tipoCondicion = esquemaDeCosto.getType(
        fragmento.typeCondition.name.value
      ) as GraphQLNamedType | undefined;
      if (!tipoCondicion) {
        memoria.set(nombre, 0);
        continue;
      }
      const costoFragmento = costoDeSeleccion(
        fragmento.selectionSet,
        tipoCondicion,
        variables,
        fragmentos,
        memoria
      );
      memoria.set(nombre, costoFragmento);
      total += costoFragmento;
    }
  }
  return total;
}

/**
 * Referencia al esquema para resolver tipos de condiciones de fragmento.
 * Se asigna al inicio de `calcularCosto`.
 */
let esquemaDeCosto: GraphQLSchema;

/**
 * Calcula el costo estimado de una operación GraphQL antes de ejecutarla.
 * Suma el costo de cada campo raíz de la operación.
 */
export function calcularCosto(
  _esquema: GraphQLSchema,
  documento: DocumentNode,
  operacion: OperationDefinitionNode,
  variables: Record<string, unknown>
): number {
  esquemaDeCosto = ESQUEMA_PROYECTO;
  const fragmentos = new Map<string, FragmentDefinitionNode>();
  for (const definicion of documento.definitions) {
    if (definicion.kind === Kind.FRAGMENT_DEFINITION) {
      fragmentos.set(definicion.name.value, definicion);
    }
  }
  const memoria = new Map<string, number>();
  const tipoRaiz =
    operacion.operation === 'mutation' ? ESQUEMA_PROYECTO.getMutationType() : ESQUEMA_PROYECTO.getQueryType();
  if (!tipoRaiz) return 0;
  return costoDeSeleccion(
    operacion.selectionSet,
    tipoRaiz,
    variables,
    fragmentos,
    memoria
  );
}

/**
 * Plugin de Apollo (falla 28, spec 014): estima el costo de la operación en
 * `didResolveOperation` (antes de ejecutar cualquier resolver) y la rechaza
 * con `TOO_MANY_REQUESTS` si supera `COSTO_MAXIMO`. Se registra en todos los
 * entornos.
 */
export const pluginDeCosto: ApolloServerPlugin = {
  async requestDidStart() {
    return {
      async didResolveOperation({ request, document, operation, schema }) {
        if (!operation) return;
        const variables = request.variables ?? {};
        const costo = calcularCosto(schema as GraphQLSchema, document, operation, variables);
        if (costo > COSTO_MAXIMO) {
          throw new GraphQLError(MENSAJE_COSTO, {
            extensions: { code: 'TOO_MANY_REQUESTS', http: { status: 400 } },
          });
        }
      },
    };
  },
};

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
