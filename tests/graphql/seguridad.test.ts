import { afterEach, describe, expect, test, vi } from 'vitest';
import { GraphQLError, type GraphQLFormattedError } from 'graphql';

import { formatError } from '../../src/graphql/seguridad';

/**
 * Simula lo que Apollo le pasa a `formatError`: el error ya formateado (con
 * el stack en `extensions.stacktrace`, como en desarrollo) y el error original.
 */
function formateadoPorApollo(error: GraphQLError): GraphQLFormattedError {
  const base = error.toJSON();
  return {
    ...base,
    extensions: { ...base.extensions, stacktrace: ['Error: detalle', '    at resolver (src/x.ts:1:1)'] },
  };
}

describe('Spec 001 · formatError (unitario)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const ESPERADOS = ['BAD_USER_INPUT', 'NOT_FOUND', 'UNAUTHENTICATED', 'FORBIDDEN', 'TOO_MANY_REQUESTS'];

  for (const codigo of ESPERADOS) {
    test(`CA-11: un error esperado ${codigo} conserva su mensaje y su código`, () => {
      const error = new GraphQLError('Mensaje para el cliente.', {
        path: ['crearPedido'],
        extensions: { code: codigo },
      });

      const resultado = formatError(formateadoPorApollo(error), error);

      expect(resultado.message).toBe('Mensaje para el cliente.');
      expect(resultado.extensions?.code).toBe(codigo);
      expect(resultado.path).toEqual(['crearPedido']);
      expect(resultado.extensions?.stacktrace).toBeUndefined();
    });
  }

  test('CA-12: un error inesperado con SQL se oculta como INTERNAL_SERVER_ERROR', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const original = new Error('syntax error at or near "FROM" en SELECT password FROM usuarios');
    const error = new GraphQLError(original.message, { path: ['yo'], originalError: original });

    const resultado = formatError(formateadoPorApollo(error), error);
    const texto = JSON.stringify(resultado);

    expect(resultado.message).toBe('Error interno del servidor.');
    expect(resultado.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    expect(resultado.extensions?.stacktrace).toBeUndefined();
    expect(texto).not.toContain('SELECT');
    expect(texto).not.toContain('usuarios');
    expect(texto).not.toContain('exception');
    expect(texto).not.toContain('src/');
  });

  test('CA-12: un código desconocido también se trata como error inesperado', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new GraphQLError('detalle interno', { extensions: { code: 'CODIGO_INVENTADO' } });

    const resultado = formatError(formateadoPorApollo(error), error);

    expect(resultado.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    expect(resultado.message).toBe('Error interno del servidor.');
  });

  test('CA-13: el detalle de un error inesperado se registra en el log del servidor', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const original = new Error('conexión rechazada a 10.89.0.2:5432');
    const error = new GraphQLError(original.message, { originalError: original });

    formatError(formateadoPorApollo(error), error);

    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).toContain('10.89.0.2:5432');
  });
});
