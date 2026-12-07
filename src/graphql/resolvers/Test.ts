import * as db from '../../db';
import { inicializarBase } from '../../inicializar';
import type { MutationResolvers } from '../generated/tipos';

/**
 * Mutaciones que existen SOLO con NODE_ENV=test (spec 001, D7).
 *
 * Dejan la base en un estado conocido antes de cada E2E. `servidor.ts` las
 * agrega al esquema únicamente en test: en desarrollo y producción la
 * operación ni siquiera valida (CA-21). Nunca reciben datos del usuario.
 */
export const mutacionesDeTest: MutationResolvers = {
  /** Borra pedidos, sus ítems y las reseñas (CA-19). */
  resetear: async () => {
    await db.query('DELETE FROM pedido_items');
    await db.query('DELETE FROM pedidos');
    await db.query('DELETE FROM comentarios');
    return true;
  },

  /** Carga usuarios y catálogo iniciales; es idempotente (CA-20). */
  sembrar: async () => {
    await inicializarBase();
    return true;
  },
};
