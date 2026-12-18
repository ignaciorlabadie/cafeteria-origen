import * as pedidos from '../../services/pedidos.service';
import { requiereRol } from '../errores';
import { pagina } from '../validacion';
import type { MesaResolvers } from '../generated/tipos';

export const Mesa: MesaResolvers = {
  id: (mesa) => String(mesa.id),
  numero: (mesa) => mesa.numero,
  /** Spec 006 (D4): solo el personal ve los pedidos de una mesa (falla 30). */
  pedidos: (mesa, { estado, limit, offset }, contexto) => {
    requiereRol(contexto, 'barista', 'mozo', 'admin');
    const paginacion = pagina({ limit, offset });
    const clave = `${mesa.id}|${estado ?? ''}`;
    return contexto.loaders.pedidosPorMesa.load(clave).then((filas) =>
      filas.slice(paginacion.desplazamiento, paginacion.desplazamiento + paginacion.limite)
    );
  },
};