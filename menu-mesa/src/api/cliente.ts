import { crearVariablesPedido } from '../domain/pedido'
import type { ItemPedido, Pedido } from '../schemas/pedidoSchema'
import type { Producto } from '../schemas/productoSchema'
import { consultar, ErrorApi } from './graphql'
import { CREAR_PEDIDO, MENU_PRODUCTOS, SEGUIR_PEDIDO } from './operaciones'

export { ErrorApi, ErrorContrato } from './graphql'
export type { Pedido } from '../schemas/pedidoSchema'

/** Productos del menú con el precio de `calcularPrecio()` del servidor. */
export async function getProductos(): Promise<Producto[]> {
  const { productos } = await consultar(MENU_PRODUCTOS)
  return productos
}

/** Confirma el pedido; el total y el estado los decide la API. */
export async function crearPedido(
  mesaId: number | null,
  items: readonly ItemPedido[],
): Promise<Pedido> {
  const { crearPedido: pedido } = await consultar(
    CREAR_PEDIDO,
    crearVariablesPedido(items, mesaId),
  )
  return pedido
}

/** Estado actual de un pedido. `pedido(id)` es `null` si no existe (spec 005). */
export async function getPedido(id: number): Promise<Pedido> {
  const { pedido } = await consultar(SEGUIR_PEDIDO, { id: String(id) })

  if (pedido === null) {
    throw new ErrorApi('No encontramos el pedido.', 'NOT_FOUND')
  }

  return pedido
}
