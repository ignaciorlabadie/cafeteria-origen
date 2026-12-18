import { describe, expect, it } from 'vitest'
import { crearVariablesPedido } from '../../domain/pedido'
import type { ItemCarrito } from '../../domain/carrito'

const expreso: ItemCarrito = {
  productoId: 5,
  nombre: 'Expreso Mediano Colombia',
  precio: 7360,
  cantidad: 2,
}

const muffin: ItemCarrito = {
  productoId: 19,
  nombre: 'Muffin de chocolate',
  precio: 2500,
  cantidad: 1,
}

describe('crearVariablesPedido', () => {
  it('CA-2: arma el input con la mesa y los ids como texto', () => {
    expect(crearVariablesPedido([expreso, muffin], 4)).toEqual({
      input: {
        mesaId: 4,
        items: [
          { productoId: '5', cantidad: 2 },
          { productoId: '19', cantidad: 1 },
        ],
      },
    })
  })

  it('CA-14: omite mesaId cuando el pedido es para retirar', () => {
    const variables = crearVariablesPedido([expreso], null)

    expect(variables).toEqual({
      input: { items: [{ productoId: '5', cantidad: 2 }] },
    })
    expect(variables.input).not.toHaveProperty('mesaId')
  })

  it('CA-2: no manda datos del carrito que la API no necesita (ni nombre ni precio)', () => {
    const variables = crearVariablesPedido([expreso], 4)

    expect(variables.input.items[0]).toEqual({ productoId: '5', cantidad: 2 })
  })
})
