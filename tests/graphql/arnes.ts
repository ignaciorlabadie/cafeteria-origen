import type { ApolloServer } from '@apollo/server';
import type { ExecutionResult } from 'graphql';

import type { Contexto, ControlSesion } from '../../src/graphql/contexto';
import { crearServidorGraphQL, type OpcionesServidor } from '../../src/graphql/servidor';
import type { UsuarioSesion } from '../../src/tipos';
import { crearLoaders } from '../../src/graphql/loaders';

/**
 * Arnés para probar resolvers sin HTTP (spec 001, D9).
 *
 * Ejecuta operaciones con `server.executeOperation` usando un contexto armado
 * a mano para cada perfil: anónimo, cliente, barista, mozo o admin. Así cada spec
 * prueba la autorización sin cookies ni login.
 */

export type Perfil = 'anonimo' | 'cliente' | 'barista' | 'mozo' | 'admin';

/** Usuarios de prueba de cada perfil (plan.md, sección Modelo). */
export const USUARIOS_DE_PRUEBA: Record<Exclude<Perfil, 'anonimo'>, UsuarioSesion> = {
  cliente: { id: 101, username: 'cliente_prueba', rol: 'cliente', nombre: 'Cliente' },
  barista: { id: 102, username: 'barista_prueba', rol: 'barista', nombre: 'Barista' },
  mozo: { id: 104, username: 'mozo_prueba', rol: 'mozo', nombre: 'Mozo' },
  admin: { id: 103, username: 'admin_prueba', rol: 'admin', nombre: 'Admin' },
};

/**
 * Sesión simulada (spec 008, plan.md D6): registra lo que piden los resolvers
 * en lugar de tocar cookies, para verificar el efecto sin HTTP.
 */
export interface SesionSimulada extends ControlSesion {
  iniciadas: UsuarioSesion[];
  cerradas: number;
}

export interface ContextoDePrueba extends Contexto {
  sesion: SesionSimulada;
}

export interface OpcionesContexto {
  /** IP de la petición. Por defecto, `127.0.0.1` (spec 008, CA-10). */
  ip?: string;
}

function sesionSimulada(): SesionSimulada {
  const sesion: SesionSimulada = {
    iniciadas: [],
    cerradas: 0,
    iniciar(usuario) {
      sesion.iniciadas.push(usuario);
    },
    cerrar() {
      sesion.cerradas += 1;
    },
  };
  return sesion;
}

/** Contexto de GraphQL para un perfil, igual al que arma `crearContexto(req, res)`. */
export function contextoDe(perfil: Perfil, opciones: OpcionesContexto = {}): ContextoDePrueba {
  return {
    usuario: perfil === 'anonimo' ? null : USUARIOS_DE_PRUEBA[perfil],
    ip: opciones.ip ?? '127.0.0.1',
    sesion: sesionSimulada(),
    loaders: crearLoaders(),
  };
}

export type Resultado = ExecutionResult<Record<string, unknown>>;

/**
 * Ejecuta una operación. El tercer argumento es un perfil o un contexto ya
 * armado con `contextoDe()`, para inspeccionar la sesión después.
 */
export type Ejecutor = (
  operacion: string,
  variables?: Record<string, unknown>,
  perfil?: Perfil | Contexto
) => Promise<Resultado>;

/** Crea un ejecutor sobre un servidor nuevo (por defecto, el de NODE_ENV). */
export function crearEjecutor(opciones?: OpcionesServidor): Ejecutor {
  const servidor: ApolloServer<Contexto> = crearServidorGraphQL(opciones);

  return async (operacion, variables = {}, perfil = 'anonimo') => {
    const contextValue = typeof perfil === 'string' ? contextoDe(perfil) : perfil;
    const respuesta = await servidor.executeOperation({ query: operacion, variables }, { contextValue });
    if (respuesta.body.kind !== 'single') {
      throw new Error('Se esperaba un único resultado (sin @defer ni @stream).');
    }
    return respuesta.body.singleResult as Resultado;
  };
}

/** Ejecutor por defecto, con el esquema del entorno de test. */
export const ejecutar: Ejecutor = crearEjecutor();

/** Código de error del primer error de un resultado. */
export function codigoDeError(resultado: Resultado): unknown {
  return resultado.errors?.[0]?.extensions?.code;
}
