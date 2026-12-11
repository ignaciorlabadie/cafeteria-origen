import { graphql, HttpResponse } from 'msw'
import {
  pedidoGraphql,
  productosGraphql,
  type PedidoGraphql,
  type ProductoGraphql,
} from './fixtures'

/** URL de la API GraphQL vista desde el navegador de los tests (jsdom). */
export const URL_GRAPHQL = 'http://localhost:5173/graphql'

/** Handlers GraphQL acotados al endpoint del menú (spec 023, FR-008). */
export const api = graphql.link(URL_GRAPHQL)

type ItemPedidoInput = { productoId: string; cantidad: number }
type NuevoPedidoInput = { mesaId?: number | null; items: ItemPedidoInput[] }

/** Cuerpo de una respuesta GraphQL con error (sin `data`). */
type CuerpoError = {
  data: null
  errors: { message: string; extensions: { code: string } }[]
}

/** Respuesta de error con la forma de GraphQL: HTTP 200 y `errors`. */
export function errorGraphql(message: string, code: string) {
  return HttpResponse.json<CuerpoError>({
    data: null,
    errors: [{ message, extensions: { code } }],
  })
}

const MESAS = new Set(Array.from({ length: 10 }, (_, i) => i + 1))

function precioDe(productoId: string): number | undefined {
  return productosGraphql.find((producto) => producto.id === productoId)
    ?.precio
}

export const handlersGraphql = [
  api.query<{ productos: ProductoGraphql[] }>('MenuProductos', () =>
    HttpResponse.json({ data: { productos: productosGraphql } }),
  ),

  api.mutation<{ crearPedido: PedidoGraphql }, { input: NuevoPedidoInput }>(
    'CrearPedido',
    ({ variables }) => {
      const { mesaId, items } = variables.input

      if (items.length < 1 || items.length > 20) {
        return errorGraphql(
          'El pedido debe tener entre 1 y 20 productos.',
          'BAD_USER_INPUT',
        )
      }

      if (mesaId !== undefined && mesaId !== null && !MESAS.has(mesaId)) {
        return errorGraphql('La mesa indicada no existe.', 'BAD_USER_INPUT')
      }

      let total = 0
      for (const item of items) {
        if (
          !Number.isInteger(item.cantidad) ||
          item.cantidad < 1 ||
          item.cantidad > 20
        ) {
          return errorGraphql(
            'La cantidad de cada producto debe estar entre 1 y 20.',
            'BAD_USER_INPUT',
          )
        }

        const precio = precioDe(item.productoId)
        if (precio === undefined) {
          return errorGraphql(
            'El producto solicitado no existe.',
            'BAD_USER_INPUT',
          )
        }

        total += precio * item.cantidad
      }

      return HttpResponse.json({
        data: {
          crearPedido: {
            ...pedidoGraphql,
            total,
            mesa:
              mesaId !== undefined && mesaId !== null
                ? { numero: mesaId }
                : null,
          },
        },
      })
    },
  ),

  api.query<{ pedido: PedidoGraphql | null }, { id: string }>(
    'SeguirPedido',
    ({ variables }) =>
      HttpResponse.json({
        data: { pedido: variables.id === pedidoGraphql.id ? pedidoGraphql : null },
      }),
  ),
]
