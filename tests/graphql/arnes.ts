import type { ApolloServer } from '@apollo/server';
import type { ExecutionResult } from 'graphql';

import type { Contexto } from '../../src/graphql/contexto';
import { crearServidorGraphQL, type OpcionesServidor } from '../../src/graphql/servidor';
import type { UsuarioSesion } from '../../src/tipos';

/**
 * Arnés para probar resolvers sin HTTP (spec 001, D9).
 *
 * Ejecuta operaciones con `server.executeOperation` usando un contexto armado
 * a mano para cada perfil: anónimo, cliente, barista o admin. Así cada spec
 * prueba la autorización sin cookies ni login.
 */

export type Perfil = 'anonimo' | 'cliente' | 'barista' | 'admin';

/** Usuarios de prueba de cada perfil (plan.md, sección Modelo). */
export const USUARIOS_DE_PRUEBA: Record<Exclude<Perfil, 'anonimo'>, UsuarioSesion> = {
  cliente: { id: 101, username: 'cliente_prueba', rol: 'cliente', nombre: 'Cliente' },
  barista: { id: 102, username: 'barista_prueba', rol: 'barista', nombre: 'Barista' },
  admin: { id: 103, username: 'admin_prueba', rol: 'admin', nombre: 'Admin' },
};

/** Contexto de GraphQL para un perfil, igual al que arma `crearContexto(req)`. */
export function contextoDe(perfil: Perfil): Contexto {
  return {
    usuario: perfil === 'anonimo' ? null : USUARIOS_DE_PRUEBA[perfil],
    loaders: {},
  };
}

export type Resultado = ExecutionResult<Record<string, unknown>>;

export type Ejecutor = (
  operacion: string,
  variables?: Record<string, unknown>,
  perfil?: Perfil
) => Promise<Resultado>;

/** Crea un ejecutor sobre un servidor nuevo (por defecto, el de NODE_ENV). */
export function crearEjecutor(opciones?: OpcionesServidor): Ejecutor {
  const servidor: ApolloServer<Contexto> = crearServidorGraphQL(opciones);

  return async (operacion, variables = {}, perfil = 'anonimo') => {
    const respuesta = await servidor.executeOperation(
      { query: operacion, variables },
      { contextValue: contextoDe(perfil) }
    );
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
