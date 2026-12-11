import { z } from 'zod'
import { ESTADOS_PEDIDO } from '../domain/estado'
import type { Pedido } from './pedidoSchema'
import { TAMANIOS, type Producto } from './productoSchema'

/**
 * Esquemas Zod de la respuesta de cada operación (spec 023, FR-003 y D4).
 *
 * Validan la forma del SDL (`ID` como texto, enums en mayúscula, campos que
 * pueden ser `null`) y la convierten a la forma del dominio que usan el
 * carrito y los componentes (ids numéricos, `tipo` en minúscula).
 */

/** `ID` del SDL → entero positivo del dominio ("5" → 5). */
const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .refine(Number.isSafeInteger)

const precioSchema = z.number().int().nonnegative()

const variedadGraphqlSchema = z.object({
  nombre: z.string().min(1),
  descripcion: z.string(),
})

const cafeGraphqlSchema = z.object({
  id: idSchema,
  tipo: z.enum(['EXPRESO', 'FILTRADO']),
  nombre: z.string().min(1),
  precio: precioSchema,
  tamanio: z.enum(TAMANIOS),
  variedad: variedadGraphqlSchema,
})

const pasteleriaGraphqlSchema = z.object({
  id: idSchema,
  tipo: z.literal('PASTELERIA'),
  nombre: z.string().min(1),
  precio: precioSchema,
  tamanio: z.null(),
  variedad: z.null(),
})

export const productoGraphqlSchema = z
  .discriminatedUnion('tipo', [cafeGraphqlSchema, pasteleriaGraphqlSchema])
  .transform((producto): Producto => {
    if (producto.tipo === 'PASTELERIA') {
      return {
        id: producto.id,
        tipo: 'pasteleria',
        nombre: producto.nombre,
        precio: producto.precio,
      }
    }

    return {
      id: producto.id,
      tipo: producto.tipo === 'EXPRESO' ? 'expreso' : 'filtrado',
      nombre: producto.nombre,
      precio: producto.precio,
      tamanio: producto.tamanio,
      variedad: {
        nombre: producto.variedad.nombre,
        descripcion: producto.variedad.descripcion,
      },
    }
  })

export const pedidoGraphqlSchema = z
  .object({
    id: idSchema,
    estado: z.enum(ESTADOS_PEDIDO),
    total: z.number().int().nonnegative(),
    mesa: z.object({ numero: z.number().int().positive() }).nullable(),
  })
  .transform(
    (pedido): Pedido => ({
      id: pedido.id,
      estado: pedido.estado,
      total: pedido.total,
      mesa: pedido.mesa === null ? null : pedido.mesa.numero,
    }),
  )

/** `data` de `MenuProductos`. */
export const menuProductosSchema = z.object({
  productos: z.array(productoGraphqlSchema),
})

/** `data` de `CrearPedido`. */
export const crearPedidoSchema = z.object({
  crearPedido: pedidoGraphqlSchema,
})

/** `data` de `SeguirPedido` (`pedido` es `null` si el id no existe). */
export const seguirPedidoSchema = z.object({
  pedido: pedidoGraphqlSchema.nullable(),
})
