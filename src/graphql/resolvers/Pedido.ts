import { estadoPublico } from '../../services/pedidos.service';
import type { PedidoResolvers } from '../generated/tipos';

export const Pedido: PedidoResolvers = {
  id: (pedido) => String(pedido.id),
  mesa: (pedido) => {
    if (pedido.mesa_id === null || pedido.mesa_numero === null) return null;
    return { id: pedido.mesa_id, numero: pedido.mesa_numero };
  },
  estado: (pedido) => estadoPublico(pedido.estado),
  items: (pedido, _argumentos, contexto) => contexto.loaders.itemsPorPedido.load(pedido.id),
  total: (pedido) => Math.round(Number(pedido.total)),
  creadoEn: (pedido) => new Date(pedido.creado_en).toISOString(),
};