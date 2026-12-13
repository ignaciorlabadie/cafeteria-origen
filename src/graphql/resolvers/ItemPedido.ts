import { noEncontrado } from '../errores';
import type { ItemPedidoResolvers } from '../generated/tipos';

export const ItemPedido: ItemPedidoResolvers = {
  producto: async (item, _argumentos, contexto) => {
    const producto = await contexto.loaders.productoPorId.load(item.producto_id);
    if (!producto) throw noEncontrado('Producto no encontrado.');
    return producto;
  },
  cantidad: (item) => item.cantidad,
  subtotal: (item) => Math.round(Number(item.precio_unitario) * item.cantidad),
};