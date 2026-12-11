import type { ItemPedido } from '../schemas/pedidoSchema'

/** Variables de la operación `CrearPedido` (input `NuevoPedidoInput` del SDL). */
export type VariablesCrearPedido = {
  input: {
    mesaId?: number
    items: { productoId: string; cantidad: number }[]
  }
}

/**
 * Arma las variables de `CrearPedido` a partir del carrito. Solo viajan el id
 * (como `ID`, es decir texto) y la cantidad: ni nombres ni precios, porque el
 * total lo calcula la API (spec 023, CA-2 y CA-14).
 */
export function crearVariablesPedido(
  items: readonly ItemPedido[],
  mesa: number | null,
): VariablesCrearPedido {
  return {
    input: {
      ...(mesa !== null ? { mesaId: mesa } : {}),
      items: items.map((item) => ({
        productoId: String(item.productoId),
        cantidad: item.cantidad,
      })),
    },
  }
}
