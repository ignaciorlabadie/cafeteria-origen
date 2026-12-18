import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { ErrorApi, ErrorContrato, consultar } from '../../api/graphql'
import { MENU_PRODUCTOS } from '../../api/operaciones'
import { productosFixture } from '../msw/fixtures'
import { api, errorGraphql, URL_GRAPHQL } from '../msw/handlers.graphql'
import { server } from '../msw/server'

describe('consultar (cliente GraphQL único)', () => {
  it('CA-1: hace un POST /graphql con JSON { operationName, query, variables }', async () => {
    const captura: { metodo?: string; tipo?: string | null; cuerpo?: unknown } = {}

    server.use(
      http.post(URL_GRAPHQL, async ({ request }) => {
        captura.metodo = request.method
        captura.tipo = request.headers.get('Content-Type')
        captura.cuerpo = await request.json()
        return HttpResponse.json({ data: { productos: [] } })
      }),
    )

    await consultar(MENU_PRODUCTOS, {})

    expect(captura.metodo).toBe('POST')
    expect(captura.tipo).toContain('application/json')
    expect(captura.cuerpo).toEqual({
      operationName: 'MenuProductos',
      query: MENU_PRODUCTOS.documento,
      variables: {},
    })
  })

  it('CA-1: resuelve con data ya validada y convertida al dominio', async () => {
    const data = await consultar(MENU_PRODUCTOS, {})

    expect(data.productos).toEqual(productosFixture)
  })

  it('CA-3: errors con HTTP 200 → ErrorApi con el message y el extensions.code', async () => {
    server.use(
      api.query('MenuProductos', () =>
        errorGraphql('Demasiadas solicitudes. Probá en un rato.', 'TOO_MANY_REQUESTS'),
      ),
    )

    const error = await consultar(MENU_PRODUCTOS, {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'Demasiadas solicitudes. Probá en un rato.',
      codigo: 'TOO_MANY_REQUESTS',
    })
  })

  it('CA-4: HTTP 400 con errors (validación de Apollo) → ErrorApi con el mensaje del servidor', async () => {
    server.use(
      http.post(URL_GRAPHQL, () =>
        HttpResponse.json(
          {
            errors: [
              {
                message: 'El documento no es válido.',
                extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
              },
            ],
          },
          { status: 400 },
        ),
      ),
    )

    const error = await consultar(MENU_PRODUCTOS, {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'El documento no es válido.',
      codigo: 'GRAPHQL_VALIDATION_FAILED',
    })
  })

  it('CA-4: HTTP 500 sin errors legibles → ErrorApi genérico con codigo HTTP_500', async () => {
    server.use(
      http.post(URL_GRAPHQL, () => new HttpResponse('Bad Gateway', { status: 500 })),
    )

    const error = await consultar(MENU_PRODUCTOS, {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'La API respondió con un error',
      codigo: 'HTTP_500',
    })
  })

  it('CA-5: red caída → ErrorApi «No se pudo conectar con la API» y codigo SIN_CONEXION', async () => {
    server.use(http.post(URL_GRAPHQL, () => HttpResponse.error()))

    const error = await consultar(MENU_PRODUCTOS, {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({
      message: 'No se pudo conectar con la API',
      codigo: 'SIN_CONEXION',
    })
  })

  it('CA-6: data que no cumple el esquema de la operación → ErrorContrato', async () => {
    server.use(
      api.query('MenuProductos', () =>
        HttpResponse.json({ data: { productos: [{ id: '5' }] } }),
      ),
    )

    await expect(consultar(MENU_PRODUCTOS, {})).rejects.toBeInstanceOf(ErrorContrato)
  })

  it('CA-6: data null sin errors → ErrorContrato', async () => {
    server.use(http.post(URL_GRAPHQL, () => HttpResponse.json({ data: null })))

    await expect(consultar(MENU_PRODUCTOS, {})).rejects.toBeInstanceOf(ErrorContrato)
  })

  it('CA-6: cuerpo que no es JSON con HTTP 200 → ErrorContrato con mensaje legible', async () => {
    server.use(
      http.post(
        URL_GRAPHQL,
        () =>
          new HttpResponse('esto no es json', {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    )

    const error = await consultar(MENU_PRODUCTOS, {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ErrorContrato)
    expect(error).toMatchObject({
      message: 'La respuesta de la API no cumple el contrato',
    })
  })
})
