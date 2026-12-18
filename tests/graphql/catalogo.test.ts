import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { prepararBase } from '../helpers';
import { codigoDeError, ejecutar } from './arnes';

/** Fila resumida del catálogo, tal como la devuelve el arnés. */
type FilaProducto = { id: string; nombre: string; tipo: string };

const LISTAR = `query Productos($filtro: FiltroProductos) {
  productos(filtro: $filtro) {
    id
    nombre
    tipo
  }
}`;

const LISTAR_CON_ORIGEN = `query Productos($filtro: FiltroProductos) {
  productos(filtro: $filtro) {
    id
    nombre
    variedad { nombre }
  }
}`;

const DETALLE = `query Producto($id: ID!) {
  producto(id: $id) {
    id
    nombre
    tipo
    tamanio
    gramosCafe
  }
}`;

/** Catálogo inicial (spec 002, CA-1): 9 expresos, 9 filtrados y 2 pastelería. */
let totalInicial = 0;
/** Id del «Muffin de chocolate» (precio 2500, pastelería). */
let idMuffin = '';
/** Id del «Espresso Mediano Colombia» (precio 7360, spec 003, CA-1). */
let idEspressoMedianoColombia = '';

async function nombresProductos(variables: Record<string, unknown>): Promise<string[]> {
  const resultado = await ejecutar(LISTAR, variables, 'anonimo');
  expect(resultado.errors).toBeUndefined();
  return ((resultado.data?.productos as unknown as { nombre: string }[]) ?? []).map(
    (fila) => fila.nombre
  );
}

async function indiceDeProductos(): Promise<Map<string, FilaProducto>> {
  const resultado = await ejecutar('query Indice { productos { id nombre tipo } }', {}, 'anonimo');
  expect(resultado.errors).toBeUndefined();
  const filas = (resultado.data?.productos as unknown as FilaProducto[]) ?? [];
  return new Map(filas.map((fila) => [fila.nombre, fila]));
}

beforeAll(async () => {
  await prepararBase();
  const indice = await indiceDeProductos();
  totalInicial = indice.size;
  idMuffin = indice.get('Muffin de chocolate')!.id;
  idEspressoMedianoColombia = indice.get('Espresso Mediano Colombia')!.id;
});

describe('Spec 002 · Catálogo por GraphQL', () => {
  test('CA-1: sin filtro, un anónimo recibe los 20 productos activos', async () => {
    expect(totalInicial).toBe(20);
    const resultado = await ejecutar(LISTAR, {}, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    const productos = (resultado.data?.productos as unknown as { id: string }[]) ?? [];
    expect(productos).toHaveLength(20);
  });

  test('CA-2: filtro por tipo EXPRESO → 9 productos todos EXPRESO; PASTELERIA → 2', async () => {
    const expresos = await ejecutar(LISTAR, { filtro: { tipo: 'EXPRESO' } }, 'anonimo');
    expect(expresos.errors).toBeUndefined();
    const filasExpreso = (expresos.data?.productos as unknown as { tipo: string }[]) ?? [];
    expect(filasExpreso).toHaveLength(9);
    expect(filasExpreso.every((fila) => fila.tipo === 'EXPRESO')).toBe(true);

    const pasteles = await ejecutar(LISTAR, { filtro: { tipo: 'PASTELERIA' } }, 'anonimo');
    expect(pasteles.errors).toBeUndefined();
    const filasPasteleria = (pasteles.data?.productos as unknown as { tipo: string }[]) ?? [];
    expect(filasPasteleria).toHaveLength(2);
    expect(filasPasteleria.every((fila) => fila.tipo === 'PASTELERIA')).toBe(true);
  });

  test('CA-3: filtro por origen Colombia → 6 productos y todos de Colombia', async () => {
    const resultado = await ejecutar(LISTAR_CON_ORIGEN, { filtro: { origen: 'Colombia' } }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    const filas = (resultado.data?.productos as unknown as { variedad: { nombre: string } | null }[]) ?? [];
    expect(filas).toHaveLength(6);
    expect(filas.every((fila) => fila.variedad?.nombre === 'Colombia')).toBe(true);
  });

  test('CA-4: origen inexistente ("Marte") → lista vacía, sin error', async () => {
    const resultado = await ejecutar(LISTAR, { filtro: { origen: 'Marte' } }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    expect((resultado.data?.productos as unknown as { id: string }[]) ?? []).toEqual([]);
  });

  test('CA-5: texto "selva" → solo la torta selva negra; la búsqueda no distingue mayúsculas', async () => {
    for (const texto of ['selva', 'SELVA']) {
      const resultado = await ejecutar(LISTAR, { filtro: { texto } }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      const nombres = ((resultado.data?.productos as unknown as { nombre: string }[]) ?? []).map(
        (fila) => fila.nombre
      );
      expect(nombres).toEqual(['Porción de torta selva negra']);
    }
  });

  test('CA-6: payloads SQL en texto se buscan literalmente: lista vacía y sin error', async () => {
    for (const texto of ["%' OR 1=1 --", '_', '%']) {
      const resultado = await ejecutar(LISTAR, { filtro: { texto } }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      expect((resultado.data?.productos as unknown as { id: string }[]) ?? []).toEqual([]);
    }
  });

  test('CA-7: precioMax compara contra calcularPrecio(): 3000 → solo el Muffin; 2500 lo incluye (límite inclusivo)', async () => {
    expect(await nombresProductos({ filtro: { precioMax: 3000 } })).toEqual(['Muffin de chocolate']);
    expect(await nombresProductos({ filtro: { precioMax: 2500 } })).toEqual(['Muffin de chocolate']);
    expect(await nombresProductos({ filtro: { precioMax: 2499 } })).toEqual([]);
  });

  test('CA-8: varios filtros a la vez (FILTRADO + Etiopía) → 3 productos', async () => {
    const resultado = await ejecutar(LISTAR, { filtro: { tipo: 'FILTRADO', origen: 'Etiopía' } }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    expect((resultado.data?.productos as unknown as { id: string }[]) ?? []).toHaveLength(3);
  });

  test('CA-9: producto desactivado no aparece en productos', async () => {
    await db.query('UPDATE productos SET activo = false WHERE nombre = $1', ['Muffin de chocolate']);
    try {
      const resultado = await ejecutar(LISTAR, {}, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      const nombres = ((resultado.data?.productos as unknown as { nombre: string }[]) ?? []).map(
        (fila) => fila.nombre
      );
      expect(nombres).not.toContain('Muffin de chocolate');
    } finally {
      await db.query('UPDATE productos SET activo = true WHERE nombre = $1', ['Muffin de chocolate']);
    }
  });

  test('CA-10: producto existente devuelve id, nombre, tipo, tamanio y gramosCafe', async () => {
    const resultado = await ejecutar(DETALLE, { id: idEspressoMedianoColombia }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    expect(resultado.data?.producto).toMatchObject({
      id: idEspressoMedianoColombia,
      nombre: 'Espresso Mediano Colombia',
      tipo: 'EXPRESO',
      tamanio: 'Mediano',
      gramosCafe: 27,
    });
  });

  test('CA-11: id inexistente o no entero positivo → null, sin error', async () => {
    for (const id of ['99999', 'abc', '-1', '0']) {
      const resultado = await ejecutar(DETALLE, { id }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.producto).toBeNull();
    }
  });

  test('CA-12: producto desactivado → producto(id) devuelve null', async () => {
    await db.query('UPDATE productos SET activo = false WHERE nombre = $1', ['Muffin de chocolate']);
    try {
      const resultado = await ejecutar(DETALLE, { id: idMuffin }, 'anonimo');
      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.producto).toBeNull();
    } finally {
      await db.query('UPDATE productos SET activo = true WHERE nombre = $1', ['Muffin de chocolate']);
    }
  });

  test('CA-13: pastelería → tamanio y gramosCafe nulos', async () => {
    const resultado = await ejecutar(DETALLE, { id: idMuffin }, 'anonimo');
    expect(resultado.errors).toBeUndefined();
    expect(resultado.data?.producto).toMatchObject({
      id: idMuffin,
      tamanio: null,
      gramosCafe: null,
    });
  });

  test('CA-14: texto de más de 100 caracteres → BAD_USER_INPUT con mensaje fijo', async () => {
    const resultado = await ejecutar(LISTAR, { filtro: { texto: 'x'.repeat(101) } }, 'anonimo');
    expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
    expect(resultado.errors?.[0]?.message).toBe('El texto de búsqueda admite hasta 100 caracteres.');
  });

  test('CA-15: precioMax negativo → BAD_USER_INPUT con mensaje fijo', async () => {
    const resultado = await ejecutar(LISTAR, { filtro: { precioMax: -1 } }, 'anonimo');
    expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
    expect(resultado.errors?.[0]?.message).toBe('El precio máximo no puede ser negativo.');
  });

  test('CA-16: productos y producto ya no responden NOT_IMPLEMENTED', async () => {
    const listado = await ejecutar('query Productos { productos { id } }', {}, 'anonimo');
    expect(listado.errors).toBeUndefined();
    expect(((listado.data?.productos as unknown as { id: string }[]) ?? []).length).toBeGreaterThan(0);

    const detalle = await ejecutar(
      'query Producto($id: ID!) { producto(id: $id) { id } }',
      { id: idMuffin },
      'anonimo'
    );
    expect(codigoDeError(detalle)).not.toBe('NOT_IMPLEMENTED');
    expect(detalle.errors).toBeUndefined();
  });
});
