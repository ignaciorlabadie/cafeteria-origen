import express from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, test } from 'vitest';
import { getIntrospectionQuery } from 'graphql';

import { crearMiddlewareGraphQL } from '../../src/graphql/servidor';
import { codigoDeError, crearEjecutor } from './arnes';

/**
 * Spec 011 · Falla 25: introspección y landing page cerradas en producción.
 * El entorno se elige al crear el servidor, sin cambiar NODE_ENV del proceso.
 */

const ejecutarEnProduccion = crearEjecutor({ entorno: 'production' });

describe('Spec 011 · introspección en producción', () => {
  test('CA-1: en producción __schema se rechaza con GRAPHQL_VALIDATION_FAILED y sin el esquema', async () => {
    const resultado = await ejecutarEnProduccion('query Mapa { __schema { types { name } } }');

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.data?.__schema).toBeUndefined();
    expect(JSON.stringify(resultado)).not.toContain('TipoProducto');
  });

  test('CA-2: en producción __type también se rechaza', async () => {
    const resultado = await ejecutarEnProduccion('query T { __type(name: "Pedido") { fields { name } } }');

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.data?.__type).toBeUndefined();
  });

  test('CA-3: en producción __typename sigue funcionando', async () => {
    const resultado = await ejecutarEnProduccion('query Tipo { __typename yo { id } }');

    expect(resultado.errors).toBeUndefined();
    expect(resultado.data).toEqual({ __typename: 'Query', yo: null });
  });
});

describe('Spec 011 · landing page en producción (HTTP)', () => {
  let appProduccion: express.Express;

  beforeAll(async () => {
    appProduccion = express();
    appProduccion.use('/graphql', express.json(), await crearMiddlewareGraphQL({ entorno: 'production' }));
  });

  test('CA-4: en producción GET /graphql con Accept text/html no sirve la landing page de Apollo', async () => {
    const res = await request(appProduccion).get('/graphql').set('Accept', 'text/html');

    expect(res.text).not.toContain('apollographql.com');
    expect(res.text.toLowerCase()).not.toContain('sandbox');
  });
});

describe('Spec 011 · introspección fuera de producción', () => {
  for (const entorno of ['development', 'test']) {
    test(`CA-5: en ${entorno} la introspección responde el esquema`, async () => {
      const resultado = await crearEjecutor({ entorno })(getIntrospectionQuery());

      expect(resultado.errors).toBeUndefined();
      expect(JSON.stringify(resultado.data)).toContain('TipoProducto');
    });
  }
});
