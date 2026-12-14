import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { prepararBase } from '../helpers';
import { codigoDeError, ejecutar } from './arnes';

const RESENAS = `query Resenas { resenas { id } }`;
const RESENAS_PAG = `query ResenasPag($limit: Int, $offset: Int) {
  resenas(limit: $limit, offset: $offset) { id }
}`;
const LISTAS_LIMIT_2 = `query Limite2 {
  p: productos(limit: 2) { id }
  u: usuarios(limit: 2) { id }
}`;
const PEDIDO_CON_MESA = `query PedidoConMesa($id: ID!) {
  pedido(id: $id) {
    mesa {
      pedidos(limit: 2) { id }
    }
  }
}`;

let mesaConPedidosId: number;
let pedidoId: number;

beforeAll(async () => {
  await prepararBase();

  // 60 reseñas para paginación
  for (let i = 0; i < 60; i++) {
    await db.query(
      'INSERT INTO comentarios (autor, texto, calificacion) VALUES ($1, $2, $3)',
      [`autor${i}`, `texto ${i}`, (i % 5) + 1]
    );
  }

  // Mesa con 3 pedidos para probar Mesa.pedidos con limit
  const { rows: mesas } = await db.query<{ id: number }>(
    'INSERT INTO mesas (numero) VALUES (99) RETURNING id'
  );
  mesaConPedidosId = mesas[0].id;

  for (let i = 0; i < 3; i++) {
    const { rows } = await db.query<{ id: number }>(
      `INSERT INTO pedidos (mesa, mesa_id, estado, total)
       VALUES ($1, $2, 'PENDIENTE', 1000) RETURNING id`,
      [`Mesa 99`, mesaConPedidosId]
    );
    if (i === 0) pedidoId = rows[0].id;
  }
});

afterAll(async () => {
  await db.cerrar();
});

function ids(resultado: unknown): string[] {
  return ((resultado as { data?: { resenas?: { id: string }[] } }).data?.resenas ?? []).map(
    (r) => r.id
  );
}

describe('Spec 014 · Paginación con limit y offset (falla 28)', () => {
  test('CA-9: 60 reseñas, sin argumentos → 50 más nuevas', async () => {
    const resultado = await ejecutar(RESENAS, {}, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    expect(ids(resultado)).toHaveLength(50);
  });

  test('CA-10: páginas de 10 sin repetir y continuadas', async () => {
    const primera = await ejecutar(RESENAS_PAG, { limit: 10, offset: 0 }, 'anonimo');
    expect(primera.errors).toBeUndefined();
    const primeraIds = ids(primera);
    expect(primeraIds).toHaveLength(10);

    const segunda = await ejecutar(RESENAS_PAG, { limit: 10, offset: 10 }, 'anonimo');
    expect(segunda.errors).toBeUndefined();
    const segundaIds = ids(segunda);
    expect(segundaIds).toHaveLength(10);

    expect(new Set([...primeraIds, ...segundaIds]).size).toBe(20);
    expect(segundaIds[0]).not.toBe(primeraIds[primeraIds.length - 1]);
  });

  test('CA-11: productos, usuarios y pedido.mesa.pedidos con limit: 2 → máximo 2 cada uno', async () => {
    const r = await ejecutar(LISTAS_LIMIT_2, {}, 'admin');
    expect(r.errors).toBeUndefined();
    expect(((r.data?.p as { id: string }[])).length).toBeLessThanOrEqual(2);
    expect(((r.data?.u as { id: string }[])).length).toBeLessThanOrEqual(2);

    const r2 = await ejecutar(PEDIDO_CON_MESA, { id: String(pedidoId) }, 'barista');
    expect(r2.errors).toBeUndefined();
    const pedidosMesa = (r2.data?.pedido as { mesa?: { pedidos: { id: string }[] } | null })?.mesa
      ?.pedidos;
    expect(pedidosMesa).toBeDefined();
    expect(pedidosMesa!.length).toBeLessThanOrEqual(2);
  });

  test('CA-12: limit fuera de 1-100 → BAD_USER_INPUT, sin SQL de la lista', async () => {
    for (const [campo, valor, perfil] of [
      ['productos', 0, 'anonimo'],
      ['productos', 101, 'anonimo'],
      ['pedidos', 1000, 'barista'],
    ] as const) {
      const consulta = `query { ${campo}(limit: ${valor}) { id } }`;
      const resultado = await ejecutar(consulta, {}, perfil);
      expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
      expect(resultado.errors?.[0]?.message).toBe('El límite debe estar entre 1 y 100.');
    }
  });

  test('CA-13: offset negativo → BAD_USER_INPUT', async () => {
    const resultado = await ejecutar('query { resenas(offset: -1) { id } }', {}, 'anonimo');
    expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
    expect(resultado.errors?.[0]?.message).toBe('El desplazamiento no puede ser negativo.');
  });

  test('CA-14: offset mayor que las filas → [] sin error', async () => {
    const resultado = await ejecutar(RESENAS_PAG, { limit: 10, offset: 1000 }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    expect(ids(resultado)).toEqual([]);
  });
});
