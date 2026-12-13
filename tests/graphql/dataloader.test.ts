import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import type { Request, Response } from 'express';

import * as db from '../../src/db';
import { crearContexto } from '../../src/graphql/contexto';
import { prepararBase } from '../helpers';
import { ejecutar } from './arnes';

type Item = {
  cantidad: number;
  subtotal: number;
  producto: { nombre: string; precio: number };
};
type Pedido = {
  id: string;
  estado: string;
  mesa: { numero: number } | null;
  items: Item[];
};
type Cola = { pedidos: Pedido[] };
type Precio = { pedido: { items: { producto: { precio: number } }[] } };

const CREAR = `mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id }
}`;
const COLA = `query ColaDetalle {
  pedidos {
    id estado
    mesa { numero }
    items { cantidad subtotal producto { nombre precio } }
  }
}`;
const COLA_MESAS = `query ColaMesas {
  pedidos { mesa { pedidos(estado: PENDIENTE) { id } } }
}`;
const PRECIO = `query PrecioPedido($id: ID!) {
  pedido(id: $id) { items { producto { precio } } }
}`;
const RESETEAR = 'mutation Resetear { resetear }';

const ESPRESSO = 'Espresso Pocillo Colombia';
const MUFFIN = 'Muffin de chocolate';
const TORTA = 'Porción de torta selva negra';

const productos: Record<string, number> = {};

async function crearPedidos(cantidad: number): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < cantidad; i += 1) {
    const r = await ejecutar(
      CREAR,
      {
        input: {
          mesaId: (i % 5) + 1,
          items: [
            { productoId: String(productos[ESPRESSO]), cantidad: 1 },
            { productoId: String(productos[MUFFIN]), cantidad: 2 },
            { productoId: String(productos[TORTA]), cantidad: 1 },
          ],
        },
      },
      'anonimo'
    );
    expect(r.errors).toBeUndefined();
    ids.push((r.data as { crearPedido: { id: string } }).crearPedido.id);
  }
  return ids;
}

const pedidosDe = (r: Awaited<ReturnType<typeof ejecutar>>): Pedido[] =>
  (r.data as Cola).pedidos;

describe('Spec 010 · Sin N+1 con DataLoader', () => {
  beforeAll(async () => {
    await prepararBase();
    const { rows } = await db.query<{ id: number; nombre: string }>(
      'SELECT id, nombre FROM productos WHERE nombre = ANY($1::text[])',
      [[ESPRESSO, MUFFIN, TORTA]]
    );
    for (const fila of rows) productos[fila.nombre] = fila.id;
  });

  beforeEach(async () => {
    const r = await ejecutar(RESETEAR);
    expect(r.errors).toBeUndefined();
  });

  test('CA-1: 20 pedidos con detalle se resuelven en ≤ 3 consultas SQL', async () => {
    await crearPedidos(20);
    db.reiniciarContador();
    const r = await ejecutar(COLA, {}, 'barista');
    expect(r.errors).toBeUndefined();
    expect(pedidosDe(r)).toHaveLength(20);
    expect(db.consultasEjecutadas()).toBeLessThanOrEqual(3);
  });

  test('CA-2: la cantidad de consultas no crece con N', async () => {
    await crearPedidos(2);
    db.reiniciarContador();
    await ejecutar(COLA, {}, 'barista');
    const conDos = db.consultasEjecutadas();

    await ejecutar(RESETEAR);
    await crearPedidos(20);
    db.reiniciarContador();
    await ejecutar(COLA, {}, 'barista');
    const conVeinte = db.consultasEjecutadas();

    expect(conVeinte).toBe(conDos);
    expect(conVeinte).toBeLessThanOrEqual(3);
  });

  test('CA-3: los pedidos de 5 mesas se obtienen en ≤ 2 consultas', async () => {
    await crearPedidos(20); // mesas 1..5
    db.reiniciarContador();
    const r = await ejecutar(COLA_MESAS, {}, 'barista');
    expect(r.errors).toBeUndefined();
    expect(db.consultasEjecutadas()).toBeLessThanOrEqual(2);
  });

  test('CA-4: los datos coinciden con los que arma SQL directo', async () => {
    await crearPedidos(5);
    const r = await ejecutar(COLA, {}, 'barista');
    expect(r.errors).toBeUndefined();
    const primero = pedidosDe(r)[0]!;

    const { rows } = await db.query<{
      nombre: string;
      cantidad: number;
      precio_unitario: string;
    }>(
      `SELECT pr.nombre, pi.cantidad, pi.precio_unitario
         FROM pedido_items pi
         JOIN productos pr ON pr.id = pi.producto_id
        WHERE pi.pedido_id = $1
        ORDER BY pi.id`,
      [Number(primero.id)]
    );

    const recibido = primero.items.map((item) => ({
      nombre: item.producto.nombre,
      cantidad: item.cantidad,
      subtotal: item.subtotal,
    }));
    const esperado = rows.map((fila) => ({
      nombre: fila.nombre,
      cantidad: fila.cantidad,
      subtotal: Math.round(Number(fila.precio_unitario) * fila.cantidad),
    }));
    expect(recibido).toEqual(esperado);
  });

  test('CA-5: dos peticiones seguidas ven el precio actualizado', async () => {
    const [id] = await crearPedidos(1);
    const antes = await ejecutar(PRECIO, { id }, 'anonimo');
    const precioAntes = (antes.data as Precio).pedido.items[0]!.producto.precio;

    try {
      await db.query('UPDATE productos SET precio_base = precio_base + 100 WHERE id = $1', [
        productos[ESPRESSO],
      ]);
      const despues = await ejecutar(PRECIO, { id }, 'anonimo');
      const precioDespues = (despues.data as Precio).pedido.items[0]!.producto.precio;
      expect(precioDespues).toBe(precioAntes + 100);
    } finally {
      await db.query('UPDATE productos SET precio_base = precio_base - 100 WHERE id = $1', [
        productos[ESPRESSO],
      ]);
    }
  });

  test('CA-6: crearContexto arma loaders distintos por petición', () => {
    const req = { headers: {}, ip: '127.0.0.1' } as unknown as Request;
    const res = {} as unknown as Response;
    const uno = crearContexto(req, res);
    const otro = crearContexto(req, res);

    expect(uno.loaders.productoPorId).toBeDefined();
    expect(uno.loaders).not.toBe(otro.loaders);
    expect(uno.loaders.productoPorId).not.toBe(otro.loaders.productoPorId);
  });

  test('CA-7: loadMany devuelve null para ids inexistentes sin romper el lote', async () => {
    const { crearLoaders } = await import('../../src/graphql/loaders');
    const loaders = crearLoaders();

    const [uno, inexistente, dos] = await loaders.productoPorId.loadMany([
      productos[ESPRESSO],
      99999,
      productos[MUFFIN],
    ]);

    expect(uno).toMatchObject({ id: productos[ESPRESSO] });
    expect(inexistente).toBeNull();
    expect(dos).toMatchObject({ id: productos[MUFFIN] });
  });
});