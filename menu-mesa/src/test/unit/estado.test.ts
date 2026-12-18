import { describe, expect, it } from 'vitest'
import { etiquetaEstado } from '../../domain/estado'

describe('etiquetaEstado', () => {
  it.each([
    ['PENDIENTE', 'pendiente'],
    ['EN_PREPARACION', 'en preparación'],
    ['LISTO', 'listo'],
    ['ENTREGADO', 'entregado'],
    ['CANCELADO', 'cancelado'],
  ] as const)('CA-19: %s se muestra como «%s»', (estado, etiqueta) => {
    expect(etiquetaEstado(estado)).toBe(etiqueta)
  })
})
