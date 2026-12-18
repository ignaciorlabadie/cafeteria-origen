import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { calcularPrecio } from '../../src/catalogo';
import { prepararBase } from '../helpers';
import { ejecutar } from './arnes';

type FilaProducto = {
  id: number;
  nombre: string;
  variedad: string | null;
  gramos: number | null;
  precio_por_gramo: number | string;
  precio_base: number | string;
};

type ProductoDetalle = {
  id: string;
  nombre: string;
  precio: number;
  variedad: { nombre: string; descripcion: string } | null;
};

const DETALLE = `query Producto($id: ID!) {
  producto(id: $id) {
    id
    nombre
    precio
    variedad { nombre descripcion }
  }
}`;

const LISTAR_PRECIOS = `query Productos { productos { id nombre precio } }`;

let filas: FilaProducto[];

beforeAll(async () => {
  await prepararBase();
  const { rows } = await db.query<FilaProducto>(
    'SELECT id, nombre, variedad, gramos, precio_por_gramo, precio_base FROM productos ORDER BY id'
  );
  filas = rows;
});

function productoDe(
  id: string,
  resultado: Awaited<ReturnType<typeof ejecutar>>
): ProductoDetalle | undefined {
  return resultado.data?.producto as ProductoDetalle | undefined;
}

describe('Spec 003 · Precio del dominio', () => {
  test('CA-1: Espresso Mediano Colombia vale 7360 (27 g x 180 + 2500)', async () => {
    const fila = filas.find((f) => f.nombre === 'Espresso Mediano Colombia');
    expect(fila).toBeDefined();
    const resultado = await ejecutar(DETALLE, { id: String(fila!.id) }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    const producto = productoDe(String(fila!.id), resultado)!;
    expect(producto).toMatchObject({
      id: String(fila!.id),
      nombre: 'Espresso Mediano Colombia',
      precio: 7360,
    });
  });

  test('CA-2: precios de referencia del parcial', async () => {
    const casos: Array<[string, number]> = [
      ['Espresso Pocillo Colombia', 5740],
      ['Espresso Taza grande Etiopía', 11140],
      ['Filtrado Taza grande Brasil', 6700],
    ];
    for (const [nombre, precioEsperado] of casos) {
      const fila = filas.find((f) => f.nombre === nombre);
      expect(fila, `no existe ${nombre}`).toBeDefined();
      const resultado = await ejecutar(DETALLE, { id: String(fila!.id) }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      const producto = productoDe(String(fila!.id), resultado)!;
      expect(producto.precio).toBe(precioEsperado);
    }
  });

  test('CA-3: pastelería — Muffin 2500, torta selva negra 4200', async () => {
    const casos: Array<[string, number]> = [
      ['Muffin de chocolate', 2500],
      ['Porción de torta selva negra', 4200],
    ];
    for (const [nombre, precioEsperado] of casos) {
      const fila = filas.find((f) => f.nombre === nombre);
      expect(fila).toBeDefined();
      const resultado = await ejecutar(DETALLE, { id: String(fila!.id) }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      const producto = productoDe(String(fila!.id), resultado)!;
      expect(producto).toMatchObject({ nombre, precio: precioEsperado });
    }
  });

  test('CA-4: cada precio de productos es calcularPrecio(fila)', async () => {
    const resultado = await ejecutar(LISTAR_PRECIOS, {}, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    const graphql = (resultado.data?.productos as unknown as Array<{ id: string; nombre: string; precio: number }>) ?? [];
    expect(graphql).toHaveLength(filas.length);
    for (const producto of graphql) {
      const fila = filas.find((f) => String(f.id) === producto.id);
      expect(fila, `fila de ${producto.id} (${producto.nombre})`).toBeDefined();
      expect(producto.precio).toBe(Math.round(calcularPrecio(fila!)));
    }
  });

  test('CA-5: si cambia precio_base en la base, el precio refleja el cambio (no cache)', async () => {
    const fila = filas.find((f) => f.nombre === 'Muffin de chocolate');
    expect(fila).toBeDefined();
    const id = String(fila!.id);
    const precioOriginal = fila!.precio_base;

    await db.query('UPDATE productos SET precio_base = 9999 WHERE id = $1', [id]);
    try {
      const resultado = await ejecutar(DETALLE, { id }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      const producto = productoDe(id, resultado)!;
      expect(producto.precio).toBe(9999);
    } finally {
      await db.query('UPDATE productos SET precio_base = $1 WHERE id = $2', [precioOriginal, id]);
      const resultado = await ejecutar(DETALLE, { id }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      const producto = productoDe(id, resultado)!;
      expect(producto.precio).toBe(Math.round(calcularPrecio(fila!)));
    }
  });

  test('CA-7: variedad de Etiopía devuelve nombre y descripción de NOTAS_ORIGEN', async () => {
    const fila = filas.find((f) => f.variedad === 'Etiopía');
    expect(fila).toBeDefined();
    const resultado = await ejecutar(DETALLE, { id: String(fila!.id) }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    const producto = productoDe(String(fila!.id), resultado)!;
    expect(producto.variedad).toEqual({
      nombre: 'Etiopía',
      descripcion: 'Acidez muy viva, cuerpo ligero, notas frutales.',
    });
  });

  test('CA-8: variedad de pastelería es null', async () => {
    const fila = filas.find((f) => f.nombre === 'Muffin de chocolate');
    expect(fila).toBeDefined();
    const resultado = await ejecutar(DETALLE, { id: String(fila!.id) }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    const producto = productoDe(String(fila!.id), resultado)!;
    expect(producto.variedad).toBeNull();
  });
});

afterAll(async () => {
  await db.cerrar();
});
