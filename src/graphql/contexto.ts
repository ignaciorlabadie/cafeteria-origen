import type { Request } from 'express';

import { obtenerSesion } from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';

/**
 * Contexto de cada operación GraphQL (spec 001, plan.md · Modelo).
 *
 * Se crea una vez por petición HTTP y nunca se comparte entre peticiones:
 * los loaders cachean resultados y mezclarlos entre usuarios filtraría datos.
 */

/** DataLoaders por petición. Los agrega la spec 010. */
export type Loaders = Record<string, never>;

export interface Contexto {
  /** Usuario de la sesión (misma cookie `sid` del TP4) o `null` si no hay. */
  usuario: UsuarioSesion | null;
  loaders: Loaders;
}

export function crearContexto(req: Request): Contexto {
  return {
    usuario: obtenerSesion(req)?.usuario ?? null,
    loaders: {},
  };
}
