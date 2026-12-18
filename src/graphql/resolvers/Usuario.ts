import type { Rol as RolGraphQL, UsuarioResolvers } from '../generated/tipos';
import type { Rol as RolInterno } from '../../tipos';

/** La base guarda el rol en minúsculas; el contrato lo expone como enum. */
const ROL_PUBLICO: Record<RolInterno, RolGraphQL> = {
  admin: 'ADMIN',
  barista: 'BARISTA',
  mozo: 'MOZO',
  cliente: 'CLIENTE',
};

/** El enum del contrato, al valor que guarda la base (spec 009, D2). */
export const ROL_INTERNO: Record<RolGraphQL, RolInterno> = {
  ADMIN: 'admin',
  BARISTA: 'barista',
  MOZO: 'mozo',
  CLIENTE: 'cliente',
};

/** `Usuario` se resuelve a partir del usuario de la sesión (`UsuarioSesion`). */
export const Usuario: UsuarioResolvers = {
  id: (usuario) => String(usuario.id),
  usuario: (usuario) => usuario.username,
  rol: (usuario) => ROL_PUBLICO[usuario.rol],
};
