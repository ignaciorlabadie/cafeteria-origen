import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse } from 'msw'
import { server } from '../msw/server'
import { api, errorGraphql } from '../msw/handlers.graphql'
import { pedidoGraphql, type PedidoGraphql } from '../msw/fixtures'
import App from '../../App'
import { CarritoProvider } from '../../context/CarritoContext'

const pedidoExitoso: PedidoGraphql = {
  ...pedidoGraphql,
  mesa: { numero: 4 },
}

type Usuario = ReturnType<typeof userEvent.setup>

function renderApp() {
  return render(
    <CarritoProvider>
      <App />
    </CarritoProvider>
  )
}

async function agregarCafe(user: Usuario) {
  await user.click(await screen.findByRole('radio', { name: 'Expreso' }))
  await user.click(screen.getByRole('radio', { name: 'Mediano' }))
  await user.click(screen.getByRole('radio', { name: 'Colombia' }))
  await user.click(screen.getByRole('button', { name: 'Agregar' }))
}

async function agregarMuffin(user: Usuario) {
  await user.click(
    screen.getByRole('button', { name: 'Agregar Muffin de chocolate' })
  )
}

function responderCrearPedido(pedido: PedidoGraphql) {
  const captura: { variables?: Record<string, unknown> } = {}

  server.use(
    api.mutation('CrearPedido', ({ variables }) => {
      captura.variables = variables
      return HttpResponse.json({ data: { crearPedido: pedido } })
    })
  )

  return captura
}

describe('Confirmar pedido', () => {
  let user: Usuario

  beforeEach(() => {
    user = userEvent.setup()
  })

  afterEach(() => {
    server.resetHandlers()
    window.history.replaceState({}, '', '/')
  })

  it('CA-2 y CA-13: envía la mesa y los items en variables y muestra la confirmación', async () => {
    window.history.replaceState({}, '', '/?mesa=4')
    const captura = responderCrearPedido(pedidoExitoso)

    renderApp()
    await agregarCafe(user)
    await agregarCafe(user)
    await agregarMuffin(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('42')).toBeInTheDocument()
    expect(screen.getByText('pendiente')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
    expect(screen.getByText('El carrito está vacío')).toBeInTheDocument()
    expect(captura.variables).toEqual({
      input: {
        mesaId: 4,
        items: [
          { productoId: '5', cantidad: 2 },
          { productoId: '19', cantidad: 1 },
        ],
      },
    })
  })

  it('CA-13: muestra el número y el total que devuelve la API, no los del carrito', async () => {
    window.history.replaceState({}, '', '/?mesa=4')
    responderCrearPedido({ ...pedidoExitoso, id: '31', total: 99999 })

    renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    const confirmacion = await screen.findByRole('region', {
      name: 'Confirmación de pedido',
    })
    expect(confirmacion).toHaveTextContent('31')
    expect(confirmacion).toHaveTextContent('$99.999')
    expect(confirmacion).not.toHaveTextContent('$7.360')
  })

  it('CA-14: omite mesaId cuando el pedido es para retirar', async () => {
    const captura = responderCrearPedido({ ...pedidoExitoso, mesa: null })

    renderApp()
    await agregarCafe(user)
    await agregarMuffin(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('42')).toBeInTheDocument()
    expect(captura.variables).toEqual({
      input: {
        items: [
          { productoId: '5', cantidad: 1 },
          { productoId: '19', cantidad: 1 },
        ],
      },
    })
  })

  it('CA-15: muestra el BAD_USER_INPUT de la API y conserva el carrito', async () => {
    server.use(
      api.mutation('CrearPedido', () =>
        errorGraphql('La mesa indicada no existe.', 'BAD_USER_INPUT')
      )
    )

    renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('La mesa indicada no existe.')).toBeInTheDocument()
    expect(screen.queryByText('El carrito está vacío')).not.toBeInTheDocument()
  })

  it('CA-16: un mensaje de error con HTML se muestra como texto', async () => {
    const mensaje = '<img src=x onerror=alert(1)>'
    server.use(
      api.mutation('CrearPedido', () => errorGraphql(mensaje, 'BAD_USER_INPUT'))
    )

    const { container } = renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText(mensaje)).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('CA-6: muestra un error de contrato y conserva el carrito', async () => {
    server.use(
      api.mutation('CrearPedido', () =>
        HttpResponse.json({ data: { crearPedido: { id: 'no-es-un-numero' } } })
      )
    )

    renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(
      await screen.findByText('La respuesta de la API no cumple el contrato')
    ).toBeInTheDocument()
    expect(screen.queryByText('El carrito está vacío')).not.toBeInTheDocument()
  })

  it('CA-15: reintenta después de un error y recién ahí vacía el carrito', async () => {
    let intentos = 0

    server.use(
      api.mutation('CrearPedido', () => {
        intentos += 1
        if (intentos === 1) {
          return errorGraphql(
            'La cantidad de cada producto debe estar entre 1 y 20.',
            'BAD_USER_INPUT'
          )
        }
        return HttpResponse.json({ data: { crearPedido: pedidoExitoso } })
      })
    )

    renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(
      await screen.findByText('La cantidad de cada producto debe estar entre 1 y 20.')
    ).toBeInTheDocument()
    expect(screen.queryByText('El carrito está vacío')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('42')).toBeInTheDocument()
    expect(screen.getByText('El carrito está vacío')).toBeInTheDocument()
  })

  it('CA-5: muestra un error si la API está caída y conserva el carrito', async () => {
    server.use(api.mutation('CrearPedido', () => HttpResponse.error()))

    renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(
      await screen.findByText('No se pudo conectar con la API')
    ).toBeInTheDocument()
    expect(screen.queryByText('El carrito está vacío')).not.toBeInTheDocument()
  })

  it('CA-17: actualiza el estado del pedido sin recargar', async () => {
    responderCrearPedido(pedidoExitoso)
    server.use(
      api.query('SeguirPedido', () =>
        HttpResponse.json({ data: { pedido: { ...pedidoExitoso, estado: 'ENTREGADO' } } })
      )
    )

    renderApp()
    await agregarCafe(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('pendiente')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))

    expect(await screen.findByText('entregado')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })
})
