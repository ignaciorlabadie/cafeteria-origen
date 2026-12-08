import type { Request, Response } from 'express';

import { crearSesion, destruirSesion, obtenerSesion } from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';

/**
 * Contexto de cada operación GraphQL (spec 001, plan.md · Modelo; spec 008, D1).
 *
 * Se crea una vez por petición HTTP y nunca se comparte entre peticiones:
 * los loaders cachean resultados y mezclarlos entre usuarios filtraría datos.
 * Los resolvers nunca reciben `req` ni `res` completos.
 */

/** DataLoaders por petición. Los agrega la spec 010. */
export type Loaders = Record<string, never>;

/** Operaciones de sesión que los resolvers pueden pedir (spec 008, FR-006). */
export interface ControlSesion {
  /** Destruye la sesión anterior y crea una nueva con su cookie (sin fijación de sesión). */
  iniciar(usuario: UsuarioSesion): void;
  /** Destruye la sesión en el servidor y borra las cookies `sid` y `csrf`. */
  cerrar(): void;
}

export interface Contexto {
  /** Usuario de la sesión (misma cookie `sid` del TP4) o `null` si no hay. */
  usuario: UsuarioSesion | null;
  /** IP de la petición, para el límite de intentos de login. */
  ip: string;
  sesion: ControlSesion;
  loaders: Loaders;
}

export function crearContexto(req: Request, res: Response): Contexto {
  return {
    usuario: obtenerSesion(req)?.usuario ?? null,
    ip: req.ip ?? '',
    sesion: {
      iniciar(usuario) {
        destruirSesion(req);
        crearSesion(req, res, usuario);
      },
      cerrar() {
        destruirSesion(req);
        res.clearCookie('sid', { path: '/' });
        res.clearCookie('csrf', { path: '/' });
      },
    },
    loaders: {},
  };
}
