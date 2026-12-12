import { noImplementado } from '../errores';
import type { MesaResolvers } from '../generated/tipos';

export const Mesa: MesaResolvers = {
  id: (mesa) => String(mesa.id),
  numero: (mesa) => mesa.numero,
  // Lo implementa la spec 006.
  pedidos: () => {
    throw noImplementado();
  },
};