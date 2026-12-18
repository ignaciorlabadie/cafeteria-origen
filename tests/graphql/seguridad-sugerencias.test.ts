import { describe, expect, test } from 'vitest';
import { GraphQLError } from 'graphql';

import { formatError } from '../../src/graphql/seguridad';
import { codigoDeError, crearEjecutor, type Resultado } from './arnes';

/**
 * Spec 017 · Falla 31 y fallas 5–7: sin sugerencias en producción y sin
 * repetir la entrada del usuario en los mensajes de error.
 */

const GENERICO = 'La consulta no es válida.';
const VARIABLE_INVALIDA = 'El valor de una variable no es válido.';
const ARGUMENTO_INVALIDO = 'Un argumento tiene un valor inválido.';

const enProduccion = crearEjecutor({ entorno: 'production' });

function primerMensaje(resultado: Resultado): string | undefined {
  return resultado.errors?.[0]?.message;
}

describe('Spec 017 · producción: los errores de la consulta no revelan el esquema', () => {
  test('CA-1: un campo inexistente responde el mensaje genérico, sin sugerencias ni nombres', async () => {
    const resultado = await enProduccion('query Q { productoz }');
    const texto = JSON.stringify(resultado);

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(primerMensaje(resultado)).toBe(GENERICO);
    expect(texto).not.toContain('Did you mean');
    expect(texto).not.toContain('producto');
  });

  test('CA-2: un campo anidado mal escrito responde lo mismo, sin nombres del esquema', async () => {
    const resultado = await enProduccion('query Q { productos { nombr } }');
    const texto = JSON.stringify(resultado);

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(primerMensaje(resultado)).toBe(GENERICO);
    expect(texto).not.toContain('Did you mean');
    expect(texto).not.toContain('Producto');
  });

  test('CA-2: un argumento mal escrito responde lo mismo, sin nombres del esquema', async () => {
    const resultado = await enProduccion('query Q { productos(filtr: {}) { id } }');
    const texto = JSON.stringify(resultado);

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(primerMensaje(resultado)).toBe(GENERICO);
    expect(texto).not.toContain('Did you mean');
    expect(texto).not.toContain('filtro');
  });

  test('CA-3: un error de sintaxis responde GRAPHQL_PARSE_FAILED con el mensaje genérico', async () => {
    const resultado = await enProduccion('query { productos { id ');

    expect(codigoDeError(resultado)).toBe('GRAPHQL_PARSE_FAILED');
    expect(primerMensaje(resultado)).toBe(GENERICO);
  });

  test('CA-4: __schema con la introspección cerrada responde el mensaje genérico', async () => {
    const resultado = await enProduccion('query M { __schema { types { name } } }');
    const texto = JSON.stringify(resultado);

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(primerMensaje(resultado)).toBe(GENERICO);
    expect(texto).not.toContain('Apollo');
    expect(texto).not.toContain('introspection');
  });

  test('CA-5: el mensaje propio de profundidad (013) se mantiene en producción', async () => {
    const resultado = await enProduccion(
      'query Siete { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } }'
    );

    expect(primerMensaje(resultado)).toBe('La consulta supera la profundidad máxima permitida (6).');
  });

  test('CA-5: el mensaje propio de varias operaciones sin operationName (015) se mantiene en producción', async () => {
    const resultado = await enProduccion('query A { yo { id } } query B { __typename }');

    expect(codigoDeError(resultado)).toBe('BAD_REQUEST');
    expect(primerMensaje(resultado)).toBe(
      'La petición tiene varias operaciones: indicá cuál ejecutar con operationName.'
    );
  });
});

describe('Spec 017 · ningún entorno repite la entrada del usuario', () => {
  for (const entorno of ['development', 'test', 'production']) {
    const ejecutarEn = crearEjecutor({ entorno });

    test(`CA-6: en ${entorno}, una variable inválida responde el mensaje fijo sin el valor`, async () => {
      const resultado = await ejecutarEn('query P($f: FiltroProductos) { productos(filtro: $f) { id } }', {
        f: { tipo: '<b>X</b>' },
      });
      const texto = JSON.stringify(resultado);

      expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
      expect(primerMensaje(resultado)).toBe(VARIABLE_INVALIDA);
      expect(texto).not.toContain('<b>');
      expect(texto).not.toContain('X</b>');
    });

    test(`CA-7: en ${entorno}, un literal del tipo equivocado responde el mensaje fijo sin el valor`, async () => {
      const resultado = await ejecutarEn(
        'mutation R { crearResena(texto: "x", puntaje: "<img src=x onerror=alert(1)>") { id } }'
      );
      const texto = JSON.stringify(resultado);

      expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(primerMensaje(resultado)).toBe(ARGUMENTO_INVALIDO);
      expect(texto).not.toContain('<img');
    });
  }

  test('CA-8: un BAD_USER_INPUT lanzado por un resolver (con path) conserva su mensaje', () => {
    const error = new GraphQLError('El pedido debe tener entre 1 y 20 productos.', {
      path: ['crearPedido'],
      extensions: { code: 'BAD_USER_INPUT' },
    });

    const resultado = formatError(error.toJSON(), error);

    expect(resultado.message).toBe('El pedido debe tener entre 1 y 20 productos.');
    expect(resultado.extensions?.code).toBe('BAD_USER_INPUT');
  });
});

describe('Spec 017 · desarrollo y test conservan las sugerencias', () => {
  test('CA-9: en test, un campo mal escrito conserva «Did you mean»', async () => {
    const resultado = await crearEjecutor({ entorno: 'test' })('query Q { productoz }');

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(primerMensaje(resultado)).toContain('Did you mean');
  });
});
