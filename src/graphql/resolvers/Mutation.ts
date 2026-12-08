import { z } from 'zod';

import { bloqueado, registrarExito, registrarFallo } from '../../services/intentos.service';
import { autenticar } from '../../services/usuarios.service';
import type { UsuarioSesion } from '../../tipos';
import { credencialesInvalidas, demasiadosIntentos } from '../errores';
import type { MutationResolvers } from '../generated/tipos';

/** Largos aceptados en el login (los mismos que la ruta REST del TP4). */
const entradaLogin = z.object({
  usuario: z.string().min(1).max(80),
  contrasena: z.string().min(1).max(200),
});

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
};
