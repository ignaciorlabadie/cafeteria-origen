import { z } from 'zod';

import { cerrarSesionesDe } from '../../middleware/sesion';
import * as conexion from '../../services/conexion.service';
import { bloqueado, registrarExito, registrarFallo } from '../../services/intentos.service';
import { autenticar, cambiarRol } from '../../services/usuarios.service';
import type { UsuarioSesion } from '../../tipos';
import {
  conErroresDeDominio,
  credencialesInvalidas,
  demasiadosIntentos,
  noEncontrado,
  requiereRol,
} from '../errores';
import type { MutationResolvers } from '../generated/tipos';
import { ROL_INTERNO } from './Usuario';

/** Largos aceptados en el login (los mismos que la ruta REST del TP4). */
const entradaLogin = z.object({
  usuario: z.string().min(1).max(80),
  contrasena: z.string().min(1).max(200),
});

/** Id de usuario: entero positivo en texto. Cualquier otra cosa no existe (spec 009, D2). */
const idUsuario = z.string().regex(/^[1-9]\d{0,9}$/).transform(Number);

/** Mutaciones implementadas. Las que todavía no tienen spec están en `pendientes.ts`. */
export const Mutation: MutationResolvers = {
  /**
   * Spec 008 (plan.md, D3). Cada ejecución es un intento, también con alias
   * (falla 26). Cualquier fallo responde el mismo error (falla 17).
   */
  login: async (_padre, argumentos, contexto) => {
    const { ip, sesion } = contexto;
    const cuenta = argumentos.usuario;

    if (bloqueado(cuenta, ip)) throw demasiadosIntentos();

    const entrada = entradaLogin.safeParse(argumentos);
    const usuario = entrada.success ? await autenticar(entrada.data.usuario, entrada.data.contrasena) : null;

    if (!usuario) {
      registrarFallo(cuenta, ip);
      throw credencialesInvalidas();
    }

    registrarExito(cuenta);
    const datosSesion: UsuarioSesion = {
      id: usuario.id,
      username: usuario.username,
      rol: usuario.rol,
      nombre: usuario.nombre,
    };
    sesion.iniciar(datosSesion);
    return datosSesion;
  },

  /** Spec 008 (D5). Idempotente: con o sin sesión devuelve `true`. */
  logout: (_padre, _argumentos, contexto) => {
    contexto.sesion.cerrar();
    return true;
  },

  /**
   * Spec 009 (D2). Nadie se cambia su propio rol (falla 19) y las sesiones
   * abiertas del afectado se cierran: el rol viejo no sobrevive (CA-7).
   */
  cambiarRol: async (_padre, argumentos, contexto) => {
    const admin = requiereRol(contexto, 'admin');
    const id = idUsuario.safeParse(argumentos.usuarioId);
    if (!id.success) throw noEncontrado('Usuario no encontrado.');

    const usuario = await conErroresDeDominio(() => cambiarRol(admin.id, id.data, ROL_INTERNO[argumentos.rol]));
    if (!usuario) throw noEncontrado('Usuario no encontrado.');

    cerrarSesionesDe(usuario.id);
    return usuario;
  },

  /** Spec 009 (D4): lista blanca y `spawn` sin shell (fallas CMD del TP4). */
  probarConexion: async (_padre, argumentos, contexto) => {
    requiereRol(contexto, 'admin');
    return conErroresDeDominio(() => conexion.probar(argumentos.host));
  },
};
