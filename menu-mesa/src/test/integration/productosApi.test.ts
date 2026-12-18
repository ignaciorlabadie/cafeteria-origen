import { describe, expect, it } from 'vitest'
import { HttpResponse } from 'msw'
import { ErrorApi, ErrorContrato, getProductos } from '../../api/cliente'
import { productosFixture } from '../msw/fixtures'
import { api, errorGraphql } from '../msw/handlers.graphql'
import { server } from '../msw/server'

describe('getProductos (operación MenuProductos)', () => {
  it('CA-10: devuelve los productos convertidos al dominio', async () => {
    const productos = await getProductos()

    expect(productos).toEqual(productosFixture)
  })

  it('CA-12: lanza ErrorApi con el message y el código de errors', async () => {
    server.use(
      api.query('MenuProductos', () =>
        errorGraphql('Error interno del servidor.', 'INTERNAL_SERVER_ERROR'),
      ),
    )

    const error = await getProductos().catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'Error interno del servidor.',
      codigo: 'INTERNAL_SERVER_ERROR',
    })
  })

  it('CA-11: lanza ErrorContrato si un café llega sin tamaño', async () => {
    server.use(
      api.query('MenuProductos', () =>
        HttpResponse.json({
          data: {
            productos: [
              {
                id: '5',
                tipo: 'EXPRESO',
                nombre: 'Expreso Mediano Colombia',
                precio: 7360,
                tamanio: null,
                variedad: null,
              },
            ],
          },
        }),
      ),
    )

    await expect(getProductos()).rejects.toBeInstanceOf(ErrorContrato)
  })
})
