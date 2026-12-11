import { describe, expect, it } from 'vitest'
import { CREAR_PEDIDO, MENU_PRODUCTOS, SEGUIR_PEDIDO } from '../../api/operaciones'

const expresoGraphql = {
  id: '5',
  tipo: 'EXPRESO',
  nombre: 'Expreso Mediano Colombia',
  precio: 7360,
  tamanio: 'Mediano',
  variedad: {
    nombre: 'Colombia',
    descripcion: 'Acidez media, cuerpo equilibrado y notas cítricas y florales',
  },
}

const filtradoGraphql = {
  ...expresoGraphql,
  id: '14',
  tipo: 'FILTRADO',
  nombre: 'Filtrado Mediano Colombia',
  precio: 5900,
}

const muffinGraphql = {
  id: '19',
  tipo: 'PASTELERIA',
  nombre: 'Muffin de chocolate',
  precio: 2500,
  tamanio: null,
  variedad: null,
}

/** Palabras del documento, separadas por espacios, llaves y paréntesis. */
function camposDe(documento: string): string[] {
  return documento.split(/[\s{}()]+/).filter(Boolean)
}

describe('operaciones del menú', () => {
  it('CA-8: las tres operaciones tienen nombre y su documento empieza con ese nombre', () => {
    expect(MENU_PRODUCTOS.nombre).toBe('MenuProductos')
    expect(CREAR_PEDIDO.nombre).toBe('CrearPedido')
    expect(SEGUIR_PEDIDO.nombre).toBe('SeguirPedido')

    expect(MENU_PRODUCTOS.documento).toMatch(/^\s*query MenuProductos\b/)
    expect(CREAR_PEDIDO.documento).toMatch(/^\s*mutation CrearPedido\(\$input: NuevoPedidoInput!\)/)
    expect(SEGUIR_PEDIDO.documento).toMatch(/^\s*query SeguirPedido\(\$id: ID!\)/)
  })

  it('CA-8: MenuProductos pide solo los campos del menú y no pide gramosCafe', () => {
    const campos = camposDe(MENU_PRODUCTOS.documento)

    for (const campo of ['productos', 'id', 'tipo', 'nombre', 'precio', 'tamanio', 'variedad', 'descripcion']) {
      expect(campos).toContain(campo)
    }
    expect(MENU_PRODUCTOS.documento).not.toContain('gramosCafe')
  })

  it('CA-8: CrearPedido y SeguirPedido no piden los ítems del pedido', () => {
    expect(CREAR_PEDIDO.documento).not.toContain('items')
    expect(SEGUIR_PEDIDO.documento).not.toContain('items')
    expect(CREAR_PEDIDO.documento).toContain('crearPedido(input: $input)')
    expect(SEGUIR_PEDIDO.documento).toContain('pedido(id: $id)')
  })

  it('CA-10: convierte la respuesta GraphQL al dominio (id numérico, tipo en minúscula)', () => {
    const data = MENU_PRODUCTOS.esquema.parse({
      productos: [expresoGraphql, filtradoGraphql, muffinGraphql],
    })

    expect(data.productos).toEqual([
      {
        id: 5,
        tipo: 'expreso',
        nombre: 'Expreso Mediano Colombia',
        precio: 7360,
        tamanio: 'Mediano',
        variedad: expresoGraphql.variedad,
      },
      {
        id: 14,
        tipo: 'filtrado',
        nombre: 'Filtrado Mediano Colombia',
        precio: 5900,
        tamanio: 'Mediano',
        variedad: expresoGraphql.variedad,
      },
      { id: 19, tipo: 'pasteleria', nombre: 'Muffin de chocolate', precio: 2500 },
    ])
  })

  it.each([
    ['sin tamanio', { ...expresoGraphql, tamanio: null }],
    ['sin variedad', { ...expresoGraphql, variedad: null }],
    ['con un tamaño desconocido', { ...expresoGraphql, tamanio: 'Balde' }],
    ['con id no numérico', { ...expresoGraphql, id: 'abc' }],
    ['con id 0', { ...expresoGraphql, id: '0' }],
    ['con precio no entero', { ...expresoGraphql, precio: 73.6 }],
    ['con un tipo desconocido', { ...expresoGraphql, tipo: 'TE' }],
  ])('CA-11: rechaza un café %s', (_caso, producto) => {
    expect(MENU_PRODUCTOS.esquema.safeParse({ productos: [producto] }).success).toBe(false)
  })

  it('CA-10: convierte el pedido creado (id numérico, mesa por número)', () => {
    const data = CREAR_PEDIDO.esquema.parse({
      crearPedido: { id: '31', estado: 'PENDIENTE', total: 17220, mesa: { numero: 4 } },
    })

    expect(data.crearPedido).toEqual({ id: 31, estado: 'PENDIENTE', total: 17220, mesa: 4 })
  })

  it('CA-14: acepta un pedido para retirar (mesa null)', () => {
    const data = CREAR_PEDIDO.esquema.parse({
      crearPedido: { id: '31', estado: 'PENDIENTE', total: 17220, mesa: null },
    })

    expect(data.crearPedido.mesa).toBeNull()
  })

  it('CA-6: rechaza un estado que no es del enum EstadoPedido', () => {
    const resultado = CREAR_PEDIDO.esquema.safeParse({
      crearPedido: { id: '31', estado: 'pendiente', total: 17220, mesa: null },
    })

    expect(resultado.success).toBe(false)
  })

  it('CA-18: SeguirPedido acepta pedido null (id inexistente)', () => {
    expect(SEGUIR_PEDIDO.esquema.parse({ pedido: null })).toEqual({ pedido: null })
  })
})
