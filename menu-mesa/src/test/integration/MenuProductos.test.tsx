import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse } from 'msw'
import { MenuProductos } from '../../components/MenuProductos'
import type { Producto } from '../../schemas/productoSchema'
import { productosGraphql } from '../msw/fixtures'
import { api, errorGraphql } from '../msw/handlers.graphql'
import { server } from '../msw/server'

function renderMenu(
  onAgregar: (producto: Producto) => void = () => undefined,
) {
  return render(<MenuProductos onAgregar={onAgregar} />)
}

function responderError(mensaje: string, codigo = 'INTERNAL_SERVER_ERROR') {
  server.use(api.query('MenuProductos', () => errorGraphql(mensaje, codigo)))
}

describe('MenuProductos', () => {
  it('muestra un indicador mientras carga', () => {
    renderMenu()

    expect(screen.getByRole('status')).toHaveTextContent('Cargando menú')
  })

  it('muestra café y pastelería cuando la API responde', async () => {
    renderMenu()

    expect(
      await screen.findByRole('heading', { name: 'Café' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Pastelería' }),
    ).toBeInTheDocument()
  })

  it('CA-9: muestra el precio que vino de la API (expreso mediano de Colombia = $7.360)', async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(await screen.findByRole('radio', { name: 'Expreso' }))
    await user.click(screen.getByRole('radio', { name: 'Mediano' }))

    expect(screen.getByText('$7.360')).toBeInTheDocument()
  })

  it('CA-9: si la API cambia el precio, el menú muestra ese precio (no recalcula)', async () => {
    server.use(
      api.query('MenuProductos', () =>
        HttpResponse.json({
          data: {
            productos: productosGraphql.map((producto) =>
              producto.id === '5' ? { ...producto, precio: 9999 } : producto,
            ),
          },
        }),
      ),
    )
    const user = userEvent.setup()
    renderMenu()

    await user.click(await screen.findByRole('radio', { name: 'Expreso' }))
    await user.click(screen.getByRole('radio', { name: 'Mediano' }))

    expect(screen.getByText('$9.999')).toBeInTheDocument()
    expect(screen.queryByText('$7.360')).not.toBeInTheDocument()
  })

  it('CA-12: muestra el message de errors y permite reintentar', async () => {
    responderError('Error interno del servidor.')
    renderMenu()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error interno del servidor.',
    )
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })

  it('CA-5: muestra un mensaje claro si la API está caída', async () => {
    server.use(api.query('MenuProductos', () => HttpResponse.error()))
    renderMenu()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo conectar con la API',
    )
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })

  it('CA-11: muestra un error si un café llega sin tamaño ni variedad', async () => {
    server.use(
      api.query('MenuProductos', () =>
        HttpResponse.json({
          data: {
            productos: [{ ...productosGraphql[4], tamanio: null, variedad: null }],
          },
        }),
      ),
    )
    renderMenu()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La respuesta de la API no cumple el contrato',
    )
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })

  it('CA-12: recarga el menú al reintentar después de un error', async () => {
    const user = userEvent.setup()
    responderError('Error interno del servidor.')
    renderMenu()

    await screen.findByRole('alert')

    server.resetHandlers()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByRole('heading', { name: 'Café' }),
    ).toBeInTheDocument()
  })

  it('CA-10: entrega el café elegido a onAgregar con el id numérico del dominio', async () => {
    const user = userEvent.setup()
    const onAgregar = vi.fn()
    renderMenu(onAgregar)

    await user.click(await screen.findByRole('radio', { name: 'Expreso' }))
    await user.click(screen.getByRole('radio', { name: 'Mediano' }))
    await user.click(screen.getByRole('radio', { name: 'Colombia' }))
    await user.click(screen.getByRole('button', { name: 'Agregar' }))

    expect(onAgregar).toHaveBeenCalledTimes(1)
    expect(onAgregar).toHaveBeenCalledWith(
      expect.objectContaining({ id: 5, tipo: 'expreso', precio: 7360 }),
    )
  })

  it('CA-10: entrega la pastelería elegida a onAgregar', async () => {
    const user = userEvent.setup()
    const onAgregar = vi.fn()
    renderMenu(onAgregar)

    await user.click(
      await screen.findByRole('button', {
        name: 'Agregar Muffin de chocolate',
      }),
    )

    expect(onAgregar).toHaveBeenCalledTimes(1)
    expect(onAgregar).toHaveBeenCalledWith(
      expect.objectContaining({ id: 19, tipo: 'pasteleria', precio: 2500 }),
    )
  })
})
