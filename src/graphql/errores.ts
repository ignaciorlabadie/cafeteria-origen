import { GraphQLError } from 'graphql';

import type { Contexto } from './contexto';
import type { Rol, UsuarioSesion } from '../tipos';
import { ErrorValidacion } from '../validacion';

/**
 * Errores esperados de la API (spec 001, D5).
 *
 * Cada error lleva un `extensions.code` estable y un mensaje en castellano,
 * apto para mostrarse tal cual al cliente. Los mensajes son fijos o los arma
 * el servidor: nunca concatenan la entrada del usuario (fallas 5–7).
 */

/** Códigos que `formatError` deja pasar tal cual (el resto se oculta). */
export const CODIGOS_ESPERADOS = [
  'BAD_USER_INPUT',
  'NOT_FOUND',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'TOO_MANY_REQUESTS',
  // Transitorio: operaciones del contrato sin spec implementada todavía.
  // Al cerrar la Fase 2 ninguna operación puede responderlo.
  'NOT_IMPLEMENTED',
] as const;

export type CodigoEsperado = (typeof CODIGOS_ESPERADOS)[number];

function errorEsperado(code: CodigoEsperado, mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code } });
}

/** Entrada inválida: cantidad fuera de rango, mesa inexistente, texto vacío. */
export function entradaInvalida(mensaje: string): GraphQLError {
  return errorEsperado('BAD_USER_INPUT', mensaje);
}

/** El recurso pedido por id no existe. */
export function noEncontrado(mensaje: string): GraphQLError {
  return errorEsperado('NOT_FOUND', mensaje);
}

export function noAutenticado(): GraphQLError {
  return errorEsperado('UNAUTHENTICATED', 'Necesitás iniciar sesión.');
}

/**
 * Login fallido (spec 008). Es el mismo para usuario inexistente, contraseña
 * incorrecta o datos inválidos: no revela qué falló (falla 17).
 */
export function credencialesInvalidas(): GraphQLError {
  return errorEsperado('UNAUTHENTICATED', 'Usuario o contraseña incorrectos.');
}

export function prohibido(): GraphQLError {
  return errorEsperado('FORBIDDEN', 'No tenés permisos para esta operación.');
}

export function demasiadosIntentos(): GraphQLError {
  return errorEsperado('TOO_MANY_REQUESTS', 'Demasiados intentos. Probá de nuevo en unos minutos.');
}

export function noImplementado(): GraphQLError {
  return errorEsperado('NOT_IMPLEMENTED', 'Esta operación todavía no está disponible.');
}

/**
 * Exige sesión y uno de los roles indicados. Devuelve el usuario (ya no nulo)
 * para que el resolver lo use sin volver a comprobarlo.
 *
 * La autorización vive en el servidor, en cada resolver: nunca solo en el
 * front ni en la query raíz (fallas 18–19 y 30).
 */
export function requiereRol(contexto: Contexto, ...roles: Rol[]): UsuarioSesion {
  const { usuario } = contexto;
  if (!usuario) throw noAutenticado();
  if (!roles.includes(usuario.rol)) throw prohibido();
  return usuario;
}

/**
 * Ejecuta una llamada al dominio y traduce su `ErrorValidacion` (el 400 del
 * TP4) a `BAD_USER_INPUT` con el mismo mensaje. Así un error esperado nunca
 * termina como `INTERNAL_SERVER_ERROR`. Cualquier otro error sigue de largo.
 */
export async function conErroresDeDominio<T>(llamada: () => Promise<T>): Promise<T> {
  try {
    return await llamada();
  } catch (err) {
    if (err instanceof ErrorValidacion) throw entradaInvalida(err.message);
    throw err;
  }
}
