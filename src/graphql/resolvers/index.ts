import type { Resolvers } from '../generated/tipos';
import { Mutation } from './Mutation';
import { ItemPedido } from './ItemPedido';
import { Mesa } from './Mesa';
import { Pedido } from './Pedido';
import { mutacionesPendientes, queriesPendientes } from './pendientes';
import { Producto } from './Producto';
import { Query } from './Query';
import { Resena } from './Resena';
import { mutacionesDeTest } from './Test';
import { Usuario } from './Usuario';

/**
 * Une los resolvers de cada tipo. Las operaciones implementadas pisan a las
 * pendientes; las mutaciones de test se agregan solo si se pide.
 */
export function crearResolvers({ conMutacionesDeTest }: { conMutacionesDeTest: boolean }): Resolvers {
  return {
    Query: { ...queriesPendientes, ...Query },
    Mutation: { ...mutacionesPendientes, ...Mutation, ...(conMutacionesDeTest ? mutacionesDeTest : {}) },
    Usuario,
    Resena,
    Producto,
    Pedido,
    ItemPedido,
    Mesa,
  };
}
