import { describe, expect, it } from 'vitest'
import { HttpResponse } from 'msw'
import { ErrorApi, crearPedido, getPedido } from '../../api/cliente'
import { CREAR_PEDIDO, SEGUIR_PEDIDO } from '../../api/operaciones'
import { pedidoGraphql } from '../msw/fixtures'
import { api, errorGraphql } from '../msw/handlers.graphql'
import { server } from '../msw/server'

const items = [
  { productoId: 5, cantidad: 2 },
  { productoId: 19, cantidad: 1 },
]

type Captura = { query?: string; variables?: Record<string, unknown> }

function capturarCrearPedido(): Captura {
  const captura: Captura = {}

  server.use(
    api.mutation('CrearPedido', ({ query, variables }) => {
      captura.query = query
      captura.variables = variables
      return HttpResponse.json({
        data: {
          crearPedido: { id: '31', estado: 'PENDIENTE', total: 17220, mesa: { numero: 4 } },
        },
      })
    }),
  )

  return captura
}

describe('crearPedido (operación CrearPedido)', () => {
  it('CA-2: manda los valores solo en variables y el texto de la query es la constante', async () => {
    const captura = capturarCrearPedido()

    const pedido = await crearPedido(4, items)

    expect(captura.query).toBe(CREAR_PEDIDO.documento)
    expect(captura.variables).toEqual({
      input: {
        mesaId: 4,
        items: [
          { productoId: '5', cantidad: 2 },
          { productoId: '19', cantidad: 1 },
        ],
      },
    })
    expect(pedido).toEqual({ id: 31, estado: 'PENDIENTE', total: 17220, mesa: 4 })
  })

  it('CA-14: omite mesaId cuando el pedido es para retirar y acepta mesa null', async () => {
    const captura: Captura = {}
    server.use(
      api.mutation('CrearPedido', ({ variables }) => {
        captura.variables = variables
        return HttpResponse.json({
          data: { crearPedido: { ...pedidoGraphql, mesa: null } },
        })
      }),
    )

    const pedido = await crearPedido(null, items)

    expect(captura.variables).toEqual({
      input: {
        items: [
          { productoId: '5', cantidad: 2 },
          { productoId: '19', cantidad: 1 },
        ],
      },
    })
    expect(pedido.mesa).toBeNull()
  })

  it('CA-15: BAD_USER_INPUT → ErrorApi con el message del servidor', async () => {
    server.use(
      api.mutation('CrearPedido', () =>
        errorGraphql(
          'La cantidad de cada producto debe estar entre 1 y 20.',
          'BAD_USER_INPUT',
        ),
      ),
    )

    const error = await crearPedido(4, items).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'La cantidad de cada producto debe estar entre 1 y 20.',
      codigo: 'BAD_USER_INPUT',
    })
  })
})

describe('getPedido (operación SeguirPedido)', () => {
  it('CA-17: manda el id como texto en variables y devuelve el estado actual', async () => {
    const captura: Captura = {}

    server.use(
      api.query('SeguirPedido', ({ query, variables }) => {
        captura.query = query
        captura.variables = variables
        return HttpResponse.json({
          data: {
            pedido: { id: '31', estado: 'EN_PREPARACION', total: 17220, mesa: { numero: 4 } },
          },
        })
      }),
    )

    const pedido = await getPedido(31)

    expect(captura.query).toBe(SEGUIR_PEDIDO.documento)
    expect(captura.variables).toEqual({ id: '31' })
    expect(pedido).toEqual({ id: 31, estado: 'EN_PREPARACION', total: 17220, mesa: 4 })
  })

  it('CA-17: devuelve el pedido del handler por defecto', async () => {
    const pedido = await getPedido(Number(pedidoGraphql.id))

    expect(pedido).toEqual({ id: 42, estado: 'PENDIENTE', total: 17220, mesa: null })
  })

  it('CA-18: pedido null → ErrorApi «No encontramos el pedido.» con codigo NOT_FOUND', async () => {
    const error = await getPedido(99999).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'No encontramos el pedido.',
      codigo: 'NOT_FOUND',
    })
  })
})
