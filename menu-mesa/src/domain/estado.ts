/** Valores del enum `EstadoPedido` del SDL. */
export const ESTADOS_PEDIDO = [
  'PENDIENTE',
  'EN_PREPARACION',
  'LISTO',
  'ENTREGADO',
  'CANCELADO',
] as const

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number]

const ETIQUETAS: Record<EstadoPedido, string> = {
  PENDIENTE: 'pendiente',
  EN_PREPARACION: 'en preparación',
  LISTO: 'listo',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado',
}

/** Texto que ve el cliente para cada estado (spec 023, CA-19). */
export function etiquetaEstado(estado: EstadoPedido): string {
  return ETIQUETAS[estado]
}
