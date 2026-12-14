import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import request from 'supertest';
import { getIntrospectionQuery, parse } from 'graphql';

import * as db from '../../src/db';
import { consultasEjecutadas, reiniciarContador } from '../../src/db';
import { app, prepararBase } from '../helpers';
import { codigoDeError, ejecutar } from './arnes';
import type { Resultado } from './arnes';

const CARA = `query Cara {
  pedidos(limit: 100) {
    mesa {
      pedidos(limit: 100) {
        items {
          producto { nombre }
        }
      }
    }
  }
}`;

const LIMITE_99 = `query Limite99 {
  pedidos(limit: 99) {
    mesa {
      pedidos(limit: 99) { id }
    }
  }
}`;

const LIMITE_100 = `query Limite100 {
  pedidos(limit: 100) {
    mesa {
      pedidos(limit: 100) { id }
    }
  }
}`;

const CON_VARIABLE = `query L($n: Int) {
  pedidos(limit: $n) {
    mesa {
      pedidos(limit: $n) { id }
    }
  }
}`;

const FRAGMENTO = `query {
  pedidos(limit: 100) { ...P }
}
fragment P on Pedido {
  mesa { pedidos(limit: 100) { id } }
}`;

const MUTACION_CARA = `mutation Cara($input: NuevoPedidoInput!) {
  crearPedido(input: $input) {
    mesa {
      pedidos(limit: 100) {
        mesa { pedidos(limit: 100) { id } }
      }
    }
  }
}`;

const CATALOGO_SITIO = `query CatalogoSitio {
  productos(filtro: {}) { id nombre tipo }
}`;

const SEIS = `query Seis {
  pedido(id: "1") {
    mesa {
      pedidos(estado: PENDIENTE) {
        items {
          producto {
            variedad { nombre }
          }
        }
      }
    }
  }
}`;

async function contar(tabla: string): Promise<number> {
  const { rows } = await db.query<{ total: string }>(`SELECT COUNT(*) AS total FROM ${tabla}`);
  return Number(rows[0].total);
}

function rechazaPorCosto(resultado: Resultado): void {
  expect(codigoDeError(resultado)).toBe('TOO_MANY_REQUESTS');
  expect(resultado.errors?.[0]?.message).toBe(
    'La consulta supera el costo máximo permitido (10000).'
  );
}

describe('Spec 014 · Costo máximo por operación (falla 28)', () => {
  beforeAll(async () => {
    await prepararBase();
  });

  afterAll(async () => {
    await db.cerrar();
  });

  test('CA-1: barista envía query Cara → TOO_MANY_REQUESTS, sin data', async () => {
    const resultado = await ejecutar(CARA, {}, 'barista');
    rechazaPorCosto(resultado);
    expect(resultado.data).toBeUndefined();
  });

  test('CA-2: query Cara no ejecuta consultas SQL', async () => {
    reiniciarContador();
    const antes = consultasEjecutadas();
    await ejecutar(CARA, {}, 'barista');
    expect(consultasEjecutadas()).toBe(antes);
  });

  test('CA-3: Limite100 (10200) se rechaza; Limite99 (9999) se acepta', async () => {
    const r100 = await ejecutar(LIMITE_100, {}, 'barista');
    rechazaPorCosto(r100);

    const r99 = await ejecutar(LIMITE_99, {}, 'barista');
    expect(codigoDeError(r99)).not.toBe('TOO_MANY_REQUESTS');
    expect(r99.errors).toBeUndefined();
  });

  test('CA-4: limit por variable: 100 se rechaza, 99 se acepta', async () => {
    const r100 = await ejecutar(CON_VARIABLE, { n: 100 }, 'barista');
    rechazaPorCosto(r100);

    const r99 = await ejecutar(CON_VARIABLE, { n: 99 }, 'barista');
    expect(codigoDeError(r99)).not.toBe('TOO_MANY_REQUESTS');
    expect(r99.errors).toBeUndefined();
  });

  test('CA-5: fragmentos con nombre y en línea también se rechazan', async () => {
    const r = await ejecutar(FRAGMENTO, {}, 'barista');
    rechazaPorCosto(r);
  });

  test('CA-6: mutación cara se rechaza y no crea ningún pedido', async () => {
    const antes = await contar('pedidos');
    const resultado = await ejecutar(
      MUTACION_CARA,
      { input: { mesaId: 4, items: [{ productoId: 1, cantidad: 1 }] } },
      'barista'
    );
    rechazaPorCosto(resultado);
    const despues = await contar('pedidos');
    expect(despues).toBe(antes);
  });

  test('CA-7: anónimo envía query Cara → TOO_MANY_REQUESTS (no UNAUTHENTICATED)', async () => {
    const resultado = await ejecutar(CARA, {}, 'anonimo');
    rechazaPorCosto(resultado);
  });

  test('CA-8: POST /graphql con query Cara responde HTTP 400', async () => {
    const res = await request(app)
      .post('/graphql')
      .send({ query: CARA });
    expect(res.status).toBe(400);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('TOO_MANY_REQUESTS');
  });

  test('CA-15: operaciones del front no reciben TOO_MANY_REQUESTS; CatalogoSitio devuelve 20', async () => {
    const r = await ejecutar(CATALOGO_SITIO, {}, 'anonimo');
    expect(codigoDeError(r)).not.toBe('TOO_MANY_REQUESTS');
    expect(r.errors).toBeUndefined();
    expect(((r.data?.productos as unknown[]) ?? []).length).toBe(20);
  });

  test('CA-16: introspección completa no se rechaza por costo', async () => {
    const resultado = await ejecutar(getIntrospectionQuery());
    expect(codigoDeError(resultado)).not.toBe('TOO_MANY_REQUESTS');
  });

  test('CA-17: query Seis (profundidad 6) como admin no recibe TOO_MANY_REQUESTS', async () => {
    const resultado = await ejecutar(SEIS, {}, 'admin');
    expect(codigoDeError(resultado)).not.toBe('TOO_MANY_REQUESTS');
  });
});
