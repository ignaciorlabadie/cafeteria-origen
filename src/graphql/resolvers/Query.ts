import type { QueryResolvers } from '../generated/tipos';

/** Queries implementadas. Las que todavía no tienen spec están en `pendientes.ts`. */
export const Query: QueryResolvers = {
  /** Usuario de la sesión actual, o `null` si no hay sesión (spec 001, CA-6, CA-7, CA-22). */
  yo: (_padre, _argumentos, contexto) => contexto.usuario,
};
