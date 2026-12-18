import { z } from 'zod'
import { ESTADOS_PEDIDO } from '../domain/estado'

/** Ítem del carrito que se envía al confirmar (ids numéricos del dominio). */
export const itemPedidoSchema = z.object({
  productoId: z.number().int().positive(),
  cantidad: z.number().int().positive(),
})

/** Pedido del dominio: lo que muestran la confirmación y el seguimiento. */
export const pedidoSchema = z.object({
  id: z.number().int().positive(),
  estado: z.enum(ESTADOS_PEDIDO),
  total: z.number().int().nonnegative(),
  mesa: z.number().int().positive().nullable(),
})

export type ItemPedido = z.infer<typeof itemPedidoSchema>
export type Pedido = z.infer<typeof pedidoSchema>
