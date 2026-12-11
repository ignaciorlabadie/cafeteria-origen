import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse } from 'msw'
import { server } from '../msw/server'
import { api, errorGraphql } from '../msw/handlers.graphql'
import { ConfirmacionPedido } from '../../components/ConfirmacionPedido'
import { pedidoFixture, pedidoGraphql, type PedidoGraphql } from '../msw/fixtures'

function responderGetPedido(estado: PedidoGraphql['estado']) {
  server.use(
    api.query('SeguirPedido', () =>
      HttpResponse.json({ data: { pedido: { ...pedidoGraphql, estado } } }),
    ),
  )
}

function responderGetPedidoError() {
  server.use(
    api.query('SeguirPedido', () =>
      errorGraphql('Pedido no encontrado', 'INTERNAL_SERVER_ERROR'),
    ),
  )
}

describe('ConfirmacionPedido', () => {
  beforeEach(() => {
    server.resetHandlers()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  it('CA-19: muestra número, estado (etiqueta) y total del pedido', () => {
    render(<ConfirmacionPedido pedido={pedidoFixture} />)

    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('pendiente')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })

  it('CA-19: muestra el pedido nuevo si se confirma otro pedido', () => {
    const { rerender } = render(<ConfirmacionPedido pedido={pedidoFixture} />)

    expect(screen.getByText('42')).toBeInTheDocument()

    const segundoPedido = {
      ...pedidoFixture,
      id: 43,
      estado: 'EN_PREPARACION' as const,
      total: 20000,
    }

    rerender(<ConfirmacionPedido pedido={segundoPedido} />)

    expect(screen.getByText('43')).toBeInTheDocument()
    expect(screen.getByText('en preparación')).toBeInTheDocument()
    expect(screen.getByText('$20.000')).toBeInTheDocument()
    expect(screen.queryByText('42')).not.toBeInTheDocument()
  })

  it('CA-17: actualiza el estado sin recargar la página', async () => {
    const user = userEvent.setup()

    render(<ConfirmacionPedido pedido={pedidoFixture} />)
    expect(screen.getByText('pendiente')).toBeInTheDocument()

    responderGetPedido('EN_PREPARACION')

    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))

    expect(await screen.findByText('en preparación')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })

  it('CA-3: muestra el error y conserva los datos anteriores si falla la consulta', async () => {
    const user = userEvent.setup()

    render(<ConfirmacionPedido pedido={pedidoFixture} />)
    expect(screen.getByText('pendiente')).toBeInTheDocument()

    responderGetPedidoError()

    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))

    expect(await screen.findByText(/Pedido no encontrado/)).toBeInTheDocument()
    expect(screen.getByText('pendiente')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })

  it('CA-18: si el pedido ya no existe (pedido null) avisa y conserva los datos', async () => {
    const user = userEvent.setup()
    server.use(
      api.query('SeguirPedido', () => HttpResponse.json({ data: { pedido: null } })),
    )

    render(<ConfirmacionPedido pedido={pedidoFixture} />)

    await user.click(screen.getByRole('button', { name: 'Actualizar estado' }))

    expect(await screen.findByText('No encontramos el pedido.')).toBeInTheDocument()
    expect(screen.getByText('pendiente')).toBeInTheDocument()
    expect(screen.getByText('$17.220')).toBeInTheDocument()
  })
})
