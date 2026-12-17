import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import request from 'supertest';

import * as db from '../../src/db';
import { app, prepararBase, productoPorNombre } from '../helpers';

/**
 * Spec 015 · Falla 29: una petición HTTP lleva una sola operación.
 * Tests por HTTP (Supertest sobre `app`), porque el batching se decide al
 * leer el cuerpo, antes de executeOperation.
 */

const MENSAJE_BATCHING = 'No se permite enviar varias operaciones en una misma petición.';
const MENSAJE_SIN_NOMBRE = 'La petición tiene varias operaciones: indicá cuál ejecutar con operationName.';

const YO = { query: 'query Yo { yo { id } }' };

async function contarPedidos(): Promise<number> {
  const { rows } = await db.query<{ total: string }>('SELECT COUNT(*) AS total FROM pedidos');
  return Number(rows[0].total);
}

function enviar(cuerpo: unknown) {
  return request(app).post('/graphql').set('Content-Type', 'application/json').send(JSON.stringify(cuerpo));
}

describe('Spec 015 · batching deshabilitado', () => {
  beforeAll(async () => {
    await prepararBase();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('CA-1: un arreglo de 2 operaciones responde 400 con BAD_REQUEST y mensaje en castellano', async () => {
    const res = await enviar([YO, YO]);

    expect(res.status).toBe(400);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_REQUEST');
    expect(res.body.errors?.[0]?.message).toBe(MENSAJE_BATCHING);
    expect(res.body.data).toBeUndefined();
  });

  test('CA-2: un arreglo de 10 mutaciones no ejecuta ninguna', async () => {
    // plan.md D3: la 004 (crearPedido) todavía no está; se usan 10 logout y se
    // verifica que no hay respuesta de ejecución.
    const res = await enviar(Array.from({ length: 10 }, () => ({ query: 'mutation Salir { logout }' })));

    expect(res.status).toBe(400);
    expect(Array.isArray(res.body)).toBe(false);
    expect(res.body.data).toBeUndefined();
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_REQUEST');
  });

  test('CA-2: un arreglo de 10 crearPedido válidos no cambia la cantidad de pedidos en la base', async () => {
    const { id } = await productoPorNombre('Espresso Pocillo Colombia');
    const crear = {
      query: 'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
      variables: { input: { items: [{ productoId: String(id), cantidad: 1 }] } },
    };
    const antes = await contarPedidos();

    const res = await enviar(Array.from({ length: 10 }, () => crear));

    expect(res.status).toBe(400);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_REQUEST');
    expect(await contarPedidos()).toBe(antes);

    // Control: la misma mutación sola sí crea un pedido, así que el arreglo se
    // rechazó por ser un lote y no por una entrada inválida.
    const sola = await enviar(crear);
    expect(sola.body.errors).toBeUndefined();
    expect(await contarPedidos()).toBe(antes + 1);
  });

  test('CA-3: un arreglo con una sola operación también se rechaza', async () => {
    const res = await enviar([YO]);

    expect(res.status).toBe(400);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_REQUEST');
    expect(res.body.errors?.[0]?.message).toBe(MENSAJE_BATCHING);
  });

  test('CA-4: con dos operaciones y operationName "A" solo se ejecuta A', async () => {
    const res = await enviar({ query: 'query A { yo { id } } query B { __typename }', operationName: 'A' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { yo: null } });
  });

  test('CA-5: dos operaciones sin operationName responden 400 BAD_REQUEST sin error interno', async () => {
    const espia = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await enviar({ query: 'query A { yo { id } } query B { __typename }' });

    expect(res.status).toBe(400);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_REQUEST');
    expect(res.body.errors?.[0]?.message).toBe(MENSAJE_SIN_NOMBRE);
    expect(res.body.data).toBeUndefined();
    expect(espia).not.toHaveBeenCalled();
  });

  test('CA-7: un objeto con una operación se ejecuta normalmente', async () => {
    const res = await enviar(YO);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { yo: null } });
  });
});
