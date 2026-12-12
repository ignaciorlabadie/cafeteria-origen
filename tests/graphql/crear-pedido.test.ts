import { beforeAll, describe, expect, test } from 'vitest';
import * as db from '../../src/db';
import {
  agente, borrarUsuarioDePrueba, crearUsuarioDePrueba,
  login, prepararBase, tokenCsrf,
} from '../helpers';
import { ejecutar } from './arnes';

type Resultado = Awaited<ReturnType<typeof ejecutar>>;
type Pedido = {
  id: string; estado: string; total: number; creadoEn: string;
  mesa: { numero: number } | null;
  items: { cantidad: number; subtotal: number; producto: { nombre: string; precio: number } }[];
};

const CREAR = `mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) {
    id estado total creadoEn
    mesa { numero }
    items { cantidad subtotal producto { nombre precio } }
  }
}`;
const ESPRESSO = 'Espresso Pocillo Colombia';
const MUFFIN = 'Muffin de chocolate';
const MESA = 3;
const MSG = {
  items: 'El pedido debe tener entre 1 y 20 productos.',
  cantidad: 'La cantidad de cada producto debe estar entre 1 y 20.',
  producto: 'El producto solicitado no existe.',
  mesa: 'La mesa indicada no existe.',
  repetido: 'Cada producto puede aparecer una sola vez en el pedido.',
};

let idEspresso = 0;
let idMuffin = 0;

const entrada = (items: { productoId: number | string; cantidad: number }[], mesaId?: number) => ({
  input: {
    ...(mesaId === undefined ? {} : { mesaId }),
    items: items.map((i) => ({ productoId: String(i.productoId), cantidad: i.cantidad })),
  },
});

const crear = (variables: unknown, perfil: 'anonimo' | 'barista' = 'anonimo'): Promise<Resultado> =>
  ejecutar(CREAR, variables as Record<string, unknown>, perfil);
const pedidoDe = (r: Resultado) => (r.data as { crearPedido?: Pedido } | undefined)?.crearPedido;
const codigoDe = (r: Resultado) => r.errors?.[0]?.extensions?.code;
const mensajeDe = (r: Resultado) => r.errors?.[0]?.message;

async function contar(tabla: 'pedidos' | 'pedido_items'): Promise<number> {
  const { rows } = await db.query<{ total: string }>(`SELECT COUNT(*) AS total FROM ${tabla}`);
  return Number(rows[0].total);
}

async function base(): Promise<Pedido> {
  const r = await crear(entrada([{ productoId: idEspresso, cantidad: 2 }, { productoId: idMuffin, cantidad: 1 }], MESA));
  expect(r.errors).toBeUndefined();
  return pedidoDe(r)!;
}

async function rechazar(variables: unknown, mensaje: string): Promise<void> {
  const pedidos = await contar('pedidos');
  const items = await contar('pedido_items');
  const r = await crear(variables);
  expect(codigoDe(r)).toBe('BAD_USER_INPUT');
  expect(mensajeDe(r)).toBe(mensaje);
  expect(await contar('pedidos')).toBe(pedidos);
  expect(await contar('pedido_items')).toBe(items);
}

describe('Spec 004 · Crear pedido', () => {
  beforeAll(async () => {
    await prepararBase();
    const { rows } = await db.query<{ id: number; nombre: string }>(
      'SELECT id, nombre FROM productos WHERE nombre = ANY($1::text[])',
      [[ESPRESSO, MUFFIN]]
    );
    idEspresso = rows.find((f) => f.nombre === ESPRESSO)!.id;
    idMuffin = rows.find((f) => f.nombre === MUFFIN)!.id;
  });

  test('CA-1: anónimo crea en mesa 3 → PENDIENTE, 2 ítems, total 13980', async () => {
    const p = await base();
    expect(p).toMatchObject({ estado: 'PENDIENTE', total: 13980, mesa: { numero: 3 } });
    expect(p.items).toHaveLength(2);
  });

  test('CA-2: subtotales 11480 y 2500 con producto.precio', async () => {
    const p = await base();
    expect(p.items.find((i) => i.producto.nombre === ESPRESSO)).toMatchObject({
      cantidad: 2, subtotal: 11480, producto: { precio: 5740 },
    });
    expect(p.items.find((i) => i.producto.nombre === MUFFIN)).toMatchObject({
      cantidad: 1, subtotal: 2500, producto: { precio: 2500 },
    });
  });

  test('CA-3: sin mesaId → mesa null', async () => {
    const r = await crear(entrada([{ productoId: idMuffin, cantidad: 1 }]));
    expect(r.errors).toBeUndefined();
    expect(pedidoDe(r)!.mesa).toBeNull();
  });

  test('CA-4: creadoEn ISO cercano a ahora', async () => {
    const p = await base();
    const fecha = new Date(p.creadoEn);
    expect(p.creadoEn).toBe(fecha.toISOString());
    expect(Math.abs(Date.now() - fecha.getTime())).toBeLessThan(60_000);
  });

  test('CA-5: base guarda mesa_id, PENDIENTE y precio_unitario', async () => {
    const p = await base();
    const { rows: filas } = await db.query<{ estado: string; mesa_id: number | null }>(
      'SELECT estado, mesa_id FROM pedidos WHERE id = $1', [p.id]
    );
    expect(filas[0]).toMatchObject({ estado: 'PENDIENTE', mesa_id: MESA });
    const { rows: items } = await db.query<{ producto_id: number; precio_unitario: string }>(
      'SELECT producto_id, precio_unitario FROM pedido_items WHERE pedido_id = $1', [p.id]
    );
    expect(Number(items.find((i) => i.producto_id === idEspresso)!.precio_unitario)).toBe(5740);
    expect(Number(items.find((i) => i.producto_id === idMuffin)!.precio_unitario)).toBe(2500);
  });

  test('CA-6: barista con sesión y CSRF crea igual', async () => {
    const usuario = 'gql_pedido_barista';
    const clave = 'Barista-004-segura';
    await crearUsuarioDePrueba(usuario, clave, 'barista');
    try {
      const a = agente();
      expect((await login(a, usuario, clave)).status).toBe(200);
      const token = await tokenCsrf(a);
      const res = await a.post('/graphql')
        .set('Content-Type', 'application/json')
        .set('X-CSRF-Token', token ?? '')
        .send({ query: CREAR, variables: entrada([{ productoId: idEspresso, cantidad: 2 }, { productoId: idMuffin, cantidad: 1 }], MESA) });
      expect(res.status).toBe(200);
      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.crearPedido).toMatchObject({ estado: 'PENDIENTE', total: 13980 });
    } finally {
      await borrarUsuarioDePrueba(usuario);
    }
  });

  test('CA-7: 0 y 21 ítems → BAD_USER_INPUT', async () => {
    await rechazar(entrada([], MESA), MSG.items);
    await rechazar(entrada(Array.from({ length: 21 }, () => ({ productoId: idMuffin, cantidad: 1 })), MESA), MSG.items);
  });

  test('CA-8: cantidad 0, 21 o -1 → BAD_USER_INPUT', async () => {
    for (const cantidad of [0, 21, -1]) await rechazar(entrada([{ productoId: idMuffin, cantidad }], MESA), MSG.cantidad);
  });

  test('CA-9: producto 99999, inactivo o "abc" → BAD_USER_INPUT', async () => {
    await rechazar(entrada([{ productoId: 99999, cantidad: 1 }], MESA), MSG.producto);
    await rechazar(entrada([{ productoId: 'abc', cantidad: 1 }], MESA), MSG.producto);
    await db.query('UPDATE productos SET activo = FALSE WHERE id = $1', [idMuffin]);
    try {
      await rechazar(entrada([{ productoId: idMuffin, cantidad: 1 }], MESA), MSG.producto);
    } finally {
      await db.query('UPDATE productos SET activo = TRUE WHERE id = $1', [idMuffin]);
    }
  });

  test('CA-10: mesa 999 → BAD_USER_INPUT', async () => {
    await rechazar(entrada([{ productoId: idMuffin, cantidad: 1 }], 999), MSG.mesa);
  });

  test('CA-11: producto repetido → BAD_USER_INPUT', async () => {
    await rechazar(entrada([{ productoId: idMuffin, cantidad: 1 }, { productoId: idMuffin, cantidad: 1 }], MESA), MSG.repetido);
  });

  test('CA-12: rechazos no dejan filas', async () => {
    const casos: [unknown, string][] = [
      [entrada([], MESA), MSG.items],
      [entrada([{ productoId: idMuffin, cantidad: 0 }], MESA), MSG.cantidad],
      [entrada([{ productoId: 99999, cantidad: 1 }], MESA), MSG.producto],
      [entrada([{ productoId: idMuffin, cantidad: 1 }], 999), MSG.mesa],
      [entrada([{ productoId: idMuffin, cantidad: 1 }, { productoId: idMuffin, cantidad: 1 }], MESA), MSG.repetido],
    ];
    for (const [v, m] of casos) await rechazar(v, m);
  });

  test('CA-13: total en el input → error de validación, sin guardar', async () => {
    const antes = await contar('pedidos');
    const r = await crear({ input: { mesaId: MESA, items: [{ productoId: String(idMuffin), cantidad: 1 }], total: 1 } });
    expect(r.errors).toBeDefined();
    expect(['BAD_USER_INPUT', 'GRAPHQL_VALIDATION_FAILED']).toContain(codigoDe(r));
    expect(pedidoDe(r)).toBeUndefined();
    expect(await contar('pedidos')).toBe(antes);
  });

  test('CA-14: crearPedido ya no responde NOT_IMPLEMENTED', async () => {
    const r = await crear(entrada([{ productoId: idMuffin, cantidad: 1 }], MESA));
    expect(r.errors).toBeUndefined();
    expect(codigoDe(r)).not.toBe('NOT_IMPLEMENTED');
  });

  test('CA-15: mesas 1..10 sin duplicar', async () => {
    await prepararBase();
    const { rows } = await db.query<{ numero: number }>('SELECT numero FROM mesas ORDER BY numero');
    expect(rows.map((f) => f.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});