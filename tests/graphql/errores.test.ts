import { describe, expect, test } from 'vitest';
import { GraphQLError } from 'graphql';

import { requiereRol } from '../../src/graphql/errores';
import { contextoDe, USUARIOS_DE_PRUEBA } from './arnes';

/** Ejecuta `fn` y devuelve el GraphQLError que lanza (o falla si no lanza). */
function capturar(fn: () => unknown): GraphQLError {
  try {
    fn();
  } catch (err) {
    if (err instanceof GraphQLError) return err;
    throw err;
  }
  throw new Error('Se esperaba que lanzara un GraphQLError');
}

describe('Spec 001 · control de roles (unitario)', () => {
  test('CA-8: sin sesión, requiereRol lanza UNAUTHENTICATED con «Necesitás iniciar sesión.»', () => {
    const error = capturar(() => requiereRol(contextoDe('anonimo'), 'admin'));
    expect(error.extensions.code).toBe('UNAUTHENTICATED');
    expect(error.message).toBe('Necesitás iniciar sesión.');
  });

  test('CA-9: un cliente que pide el rol admin recibe FORBIDDEN', () => {
    const error = capturar(() => requiereRol(contextoDe('cliente'), 'admin'));
    expect(error.extensions.code).toBe('FORBIDDEN');
    expect(error.message).toBe('No tenés permisos para esta operación.');
  });

  test('CA-9: un barista que pide solo admin recibe FORBIDDEN', () => {
    const error = capturar(() => requiereRol(contextoDe('barista'), 'admin'));
    expect(error.extensions.code).toBe('FORBIDDEN');
  });

  test('CA-10: un admin pasa el control y recibe su usuario', () => {
    const usuario = requiereRol(contextoDe('admin'), 'admin');
    expect(usuario).toEqual(USUARIOS_DE_PRUEBA.admin);
  });

  test('CA-10: con varios roles permitidos, alcanza con tener uno', () => {
    const usuario = requiereRol(contextoDe('barista'), 'barista', 'mozo', 'admin');
    expect(usuario.rol).toBe('barista');
  });
});
