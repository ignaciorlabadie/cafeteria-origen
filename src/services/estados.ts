import type { EstadoPedido } from '../tipos';

/** Transiciones válidas del negocio (spec 006, D1). */
export const TRANSICIONES: Record<EstadoPedido, readonly EstadoPedido[]> = {
  PENDIENTE: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO'],
  LISTO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

/** Regla pura: no toca la base (FR-002). */
export function puedeTransicionar(desde: EstadoPedido, hacia: EstadoPedido): boolean {
  return TRANSICIONES[desde].includes(hacia);
}

const INTERNOS: Record<EstadoPedido, readonly string[]> = {
  PENDIENTE: ['PENDIENTE', 'abierto'],
  EN_PREPARACION: ['EN_PREPARACION', 'preparando'],
  LISTO: ['LISTO'],
  ENTREGADO: ['ENTREGADO'],
  CANCELADO: ['CANCELADO'],
};

/** Valores que puede tener la columna para un estado del enum (incluye los del REST). */
export function internos(estado: EstadoPedido): string[] {
  return [...INTERNOS[estado]];
}