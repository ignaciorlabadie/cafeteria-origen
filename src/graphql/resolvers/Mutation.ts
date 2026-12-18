import { z } from 'zod';

import { cerrarSesionesDe } from '../../middleware/sesion';
import * as comentarios from '../../services/comentarios.service';
import * as conexion from '../../services/conexion.service';
import { bloqueado, registrarExito, registrarFallo } from '../../services/intentos.service';
import * as pedidos from '../../services/pedidos.service';
import { autenticar, cambiarRol } from '../../services/usuarios.service';
import type { UsuarioSesion } from '../../tipos';
import {
  conErroresDeDominio,
  credencialesInvalidas,
  demasiadosIntentos,
  entradaInvalida,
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

/** Reseña nueva (spec 007, D2). El autor no es un argumento: sale de la sesión. */
const LARGO_RESENA = 'La reseña debe tener entre 1 y 500 caracteres.';
const RANGO_PUNTAJE = 'El puntaje debe estar entre 1 y 5.';
const entradaResena = z.object({
  texto: z.string().trim().min(1, LARGO_RESENA).max(500, LARGO_RESENA),
  puntaje: z.number().int(RANGO_PUNTAJE).min(1, RANGO_PUNTAJE).max(5, RANGO_PUNTAJE),
});

/** Id de usuario: entero positivo en texto. Cualquier otra cosa no existe (spec 009, D2). */
const idUsuario = z.string().regex(/^[1-9]\d{0,9}$/).transform(Number);
const MENSAJE_ITEMS_PEDIDO = 'El pedido debe tener entre 1 y 20 productos.';
const MENSAJE_CANTIDAD_PEDIDO = 'La cantidad de cada producto debe estar entre 1 y 20.';
const MENSAJE_PRODUCTO_PEDIDO = 'El producto solicitado no existe.';

const idProductoPedido = z.string().regex(/^[1-9]\d{0,9}$/, MENSAJE_PRODUCTO_PEDIDO);

const entradaPedido = z.object({
  input: z.object({
    mesaId: z.number().int().positive('La mesa indicada no existe.').nullish(),
    items: z
      .array(
        z.object({
          productoId: idProductoPedido,
          cantidad: z
            .number()
            .int(MENSAJE_CANTIDAD_PEDIDO)
            .min(1, MENSAJE_CANTIDAD_PEDIDO)
            .max(20, MENSAJE_CANTIDAD_PEDIDO),
        })
      )
      .min(1, MENSAJE_ITEMS_PEDIDO)
      .max(20, MENSAJE_ITEMS_PEDIDO),
  }),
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

  /**
   * Spec 007 (D1, D2). Cualquier rol con sesión, con la lista explícita para
   * que un rol nuevo no quede habilitado sin decidirlo. Autor = sesión.
   */
  crearResena: async (_padre, argumentos, contexto) => {
    const usuario = requiereRol(contexto, 'cliente', 'barista', 'mozo', 'admin');
    const entrada = entradaResena.safeParse(argumentos);
    if (!entrada.success) throw entradaInvalida(entrada.error.issues[0]?.message ?? LARGO_RESENA);

    const { texto, puntaje } = entrada.data;
    return conErroresDeDominio(() =>
      comentarios.publicar({ autor: usuario.username, texto, calificacion: puntaje })
    );
  },

  crearPedido: async (_padre, argumentos) => {
    const entrada = entradaPedido.safeParse(argumentos);
    if (!entrada.success) {
      throw entradaInvalida(entrada.error.issues[0]?.message ?? MENSAJE_ITEMS_PEDIDO);
    }

    const { mesaId, items } = entrada.data.input;
    const id = await conErroresDeDominio(() =>
      pedidos.registrar(
        mesaId ?? null,
        items.map((item) => ({ productoId: Number(item.productoId), cantidad: item.cantidad }))
      )
    );

    const fila = await pedidos.obtenerFila(id);
    if (!fila) throw new Error('El pedido recién creado no se pudo leer.');
    return fila;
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

  /** Spec 006 (D2, D4): solo barista o admin; transición validada y atómica. */
  cambiarEstadoPedido: async (_padre, { id, estado }, contexto) => {
    requiereRol(contexto, 'barista', 'admin');
    const fila = await conErroresDeDominio(() => pedidos.cambiarEstadoValidado(id, estado));
    if (!fila) throw noEncontrado('Pedido no encontrado.');
    return fila;
  },
};
