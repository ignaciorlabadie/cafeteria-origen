import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse } from 'msw'
import { server } from '../msw/server'
import { api, errorGraphql } from '../msw/handlers.graphql'
import { pedidoGraphql, type PedidoGraphql } from '../msw/fixtures'
import App from '../../App'
import { CarritoProvider } from '../../context/CarritoContext'

function responderPedidoExitoso() {
  server.use(
    api.mutation('CrearPedido', () =>
      HttpResponse.json({ data: { crearPedido: pedidoGraphql } }),
    ),
  )
}

function responderPedidoError(mensaje: string, codigo = 'BAD_USER_INPUT') {
  server.use(api.mutation('CrearPedido', () => errorGraphql(mensaje, codigo)))
}

function responderGetPedido(estado: PedidoGraphql['estado']) {
  server.use(
    api.query('SeguirPedido', () =>
      HttpResponse.json({ data: { pedido: { ...pedidoGraphql, estado } } }),
    ),
  )
}

function responderGetPedidoError(codigo = 'INTERNAL_SERVER_ERROR') {
  server.use(
    api.query('SeguirPedido', () => errorGraphql('Pedido no encontrado', codigo)),
  )
}

async function agregarProductoAlCarrito(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('radio', { name: 'Expreso' }))
  await user.click(screen.getByRole('radio', { name: 'Mediano' }))
  await user.click(screen.getByRole('radio', { name: 'Colombia' }))
  await user.click(screen.getByRole('button', { name: 'Agregar' }))
}

describe('App', () => {
  let user: ReturnType<typeof userEvent.setup>

  beforeEach(async () => {
    user = userEvent.setup()
  })

  afterEach(() => {
    server.resetHandlers()
    window.history.replaceState({}, '', '/')
  })

  it('renderiza el encabezado de mesa por defecto', () => {
    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    expect(screen.getByText('Retirar en la barra')).toBeInTheDocument()
  })

  it('muestra la mesa del QR cuando está dentro del catálogo', () => {
    window.history.replaceState({}, '', '/?mesa=4')

    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    expect(screen.getByText('Mesa 4')).toBeInTheDocument()
  })

  it.each(['11', '999'])(
    'trata ?mesa=%s como retiro en la barra',
    (mesa) => {
      window.history.replaceState({}, '', `/?mesa=${mesa}`)

      render(
        <CarritoProvider>
          <App />
        </CarritoProvider>
      )

      expect(screen.getByText('Retirar en la barra')).toBeInTheDocument()
      expect(screen.queryByText(/Mesa \d/)).not.toBeInTheDocument()
    }
  )

  it('renderiza el componente Carrito vacío por defecto', () => {
    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    expect(screen.getByText('El carrito está vacío')).toBeInTheDocument()
  })

  it('CA-13: confirma el pedido, vacía el carrito y muestra la confirmación', async () => {
    responderPedidoExitoso()

    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    await agregarProductoAlCarrito(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('42')).toBeInTheDocument()
    expect(await screen.findByText('pendiente')).toBeInTheDocument()
    expect(await screen.findByText('$17.220')).toBeInTheDocument()
    expect(screen.getByText('El carrito está vacío')).toBeInTheDocument()
  })

  it('CA-15: muestra el error de la API y no vacía el carrito si falla', async () => {
    responderPedidoError('Producto no encontrado')

    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    await agregarProductoAlCarrito(user)

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText(/Producto no encontrado/)).toBeInTheDocument()
    expect(screen.queryByText('El carrito está vacío')).not.toBeInTheDocument()
    expect(screen.queryByText('42')).not.toBeInTheDocument()
  })

  it('CA-17: actualiza el estado del pedido sin recargar', async () => {
    responderPedidoExitoso()
    responderGetPedido('PENDIENTE')

    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    await agregarProductoAlCarrito(user)
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('pendiente')).toBeInTheDocument()

    responderGetPedido('ENTREGADO')
    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))

    expect(await screen.findByText('entregado')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })

  it('CA-3: muestra error al actualizar estado y conserva datos anteriores', async () => {
    responderPedidoExitoso()
    responderGetPedidoError()

    render(
      <CarritoProvider>
        <App />
      </CarritoProvider>
    )

    await agregarProductoAlCarrito(user)
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByText('pendiente')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))

    expect(await screen.findByText(/Pedido no encontrado/)).toBeInTheDocument()
    expect(screen.getByText('pendiente')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })
})