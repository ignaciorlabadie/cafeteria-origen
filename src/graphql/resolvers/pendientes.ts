import { noImplementado } from '../errores';
import type { MutationResolvers, QueryResolvers } from '../generated/tipos';

/**
 * Operaciones del contrato que todavía no tienen spec implementada
 * (spec 001, D8). Responden `NOT_IMPLEMENTED` en lugar de terminar como
 * `INTERNAL_SERVER_ERROR`, para no confundir trabajo pendiente con un bug.
 *
 * Cada spec que implementa una operación la borra de esta lista. Al cerrar
 * la Fase 2 este archivo tiene que quedar vacío y eliminarse.
 */

function pendiente(): never {
  throw noImplementado();
}

export const queriesPendientes: QueryResolvers = {
  productos: pendiente, // spec 002
  producto: pendiente, // spec 002
  pedido: pendiente, // spec 005
  pedidos: pendiente, // spec 006
  resenas: pendiente, // spec 007
  reportePorOrigen: pendiente, // spec 009
  usuarios: pendiente, // spec 009
};

export const mutacionesPendientes: MutationResolvers = {
  login: pendiente, // spec 008
  logout: pendiente, // spec 008
  crearPedido: pendiente, // spec 004
  cambiarEstadoPedido: pendiente, // spec 006
  crearResena: pendiente, // spec 007
  cambiarRol: pendiente, // spec 009
  probarConexion: pendiente, // spec 009
};
