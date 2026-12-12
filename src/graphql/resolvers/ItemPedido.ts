import type { ItemPedidoResolvers } from '../generated/tipos';

export const ItemPedido: ItemPedidoResolvers = {
  producto: (item) => item.producto,
  cantidad: (item) => item.cantidad,
  subtotal: (item) => Math.round(Number(item.precio_unitario) * item.cantidad),
};