import { beforeAll, beforeEach, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import type { EstadoPedido } from '../../src/tipos';
import { prepararBase } from '../helpers';
import { ejecutar, type Perfil } from './arnes';

type Resultado = Awaited<ReturnType<typeof ejecutar>>;
type Pedido = { id: string; estado: EstadoPedido; mesa: { numero: number } | null };
type Cola = { pedidos: Pedido[] };
type PedidoCambiado = { id: string; estado: EstadoPedido };
type Cambio = { cambiarEstadoPedido: PedidoCambiado };
type PedidoConMesa = {
  id: string;
  estado: EstadoPedido;
  mesa: { numero: number; pedidos: { id: string }[] } | null;
};

const CREAR = `mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado mesa { numero } }
}`;
const COLA = `query Cola($mesaId: Int, $estado: EstadoPedido) {
  pedidos(mesaId: $mesaId, estado: $estado) { id estado mesa { numero } }
}`;
const CAMBIAR = `mutation CambiarEstado($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}`;
const PEDIDO_MESA = `query PedidoMesa($id: ID!) {
  pedido(id: $id) {
    id
    estado
    mesa { numero pedidos(estado: PENDIENTE) { id } }
  }
}`;
const PEDIDO_MESA_SIN_ESTADO = `query PedidoMesaSinEstado($id: ID!) {
  pedido(id: $id) {
    id
    estado
    mesa { numero pedidos { id } }
  }
}`;
const RESETEAR = 'mutation Resetear { resetear }';
const ESPRESSO = 'Espresso Pocillo Colombia';
const MESA_A = 3;
const MESA_B = 4;

const RUTA: Record<EstadoPedido, EstadoPedido[]> = {
  PENDIENTE: [],
  EN_PREPARACION: ['EN_PREPARACION'],
  LISTO: ['EN_PREPARACION', 'LISTO'],
  ENTREGADO: ['EN_PREPARACION', 'LISTO', 'ENTREGADO'],
  CANCELADO: ['CANCELADO'],
};

let idEspresso = 0;

const crear = async (mesaId: number): Promise<string> => {
  const r = await ejecutar(
    CREAR,
    { input: { mesaId, items: [{ productoId: String(idEspresso), cantidad: 1 }] } },
    'anonimo'
  );
  expect(r.errors).toBeUndefined();
  return (r.data as { crearPedido: Pedido }).crearPedido.id;
};

const cambiar = (
  id: string,
  estado: EstadoPedido,
  perfil: Perfil = 'barista'
): Promise<Resultado> => ejecutar(CAMBIAR, { id, estado }, perfil);

const cola = (variables: Record<string, unknown>, perfil: Perfil = 'barista'): Promise<Resultado> =>
  ejecutar(COLA, variables, perfil);

const pedidosDe = (r: Resultado): Pedido[] => (r.data as Cola | undefined)?.pedidos ?? [];
const idsDe = (r: Resultado): string[] => pedidosDe(r).map((p) => p.id);
const codigoDe = (r: Resultado): unknown => r.errors?.[0]?.extensions?.code;
const mensajeDe = (r: Resultado): string | undefined => r.errors?.[0]?.message;

async function estadoEnBase(id: string): Promise<string> {
  const { rows } = await db.query<{ estado: string }>(
    'SELECT estado FROM pedidos WHERE id = $1',
    [Number(id)]
  );
  return rows[0].estado;
}

async function avanzar(id: string, ...estados: EstadoPedido[]): Promise<void> {
  for (const estado of estados) {
    const r = await cambiar(id, estado);
    expect(r.errors).toBeUndefined();
  }
}

async function enEstado(estado: EstadoPedido): Promise<string> {
  const id = await crear(MESA_A);
  await avanzar(id, ...RUTA[estado]);
  return id;
}

describe('Spec 006 · Cola de la barra y estados del pedido', () => {
  beforeAll(async () => {
    await prepararBase();
    const { rows } = await db.query<{ id: number }>(
      'SELECT id FROM productos WHERE nombre = $1',
      [ESPRESSO]
    );
    idEspresso = rows[0].id;
  });

  beforeEach(async () => {
    const r = await ejecutar(RESETEAR);
    expect(r.errors).toBeUndefined();
  });

  test('CA-1: barista ve los PENDIENTE en orden de creación', async () => {
    const a = await crear(MESA_A);
    const b = await crear(MESA_A);
    const c = await crear(MESA_A);

    const r = await cola({ estado: 'PENDIENTE' }, 'barista');

    expect(r.errors).toBeUndefined();
    expect(idsDe(r)).toEqual([a, b, c]);
  });

  test('CA-2: mozo filtra por mesa y por mesa + estado', async () => {
    const pendiente = await crear(MESA_A);
    const preparando = await crear(MESA_A);
    const otraMesa = await crear(MESA_B);
    await cambiar(preparando, 'EN_PREPARACION');

    const soloMesa = await cola({ mesaId: MESA_A }, 'mozo');
    expect(soloMesa.errors).toBeUndefined();
    expect(idsDe(soloMesa)).toEqual([pendiente, preparando]);

    const mesaYEstado = await cola({ mesaId: MESA_A, estado: 'PENDIENTE' }, 'mozo');
    expect(mesaYEstado.errors).toBeUndefined();
    expect(idsDe(mesaYEstado)).toEqual([pendiente]);
    expect(idsDe(mesaYEstado)).not.toContain(otraMesa);
  });

  test('CA-3: admin sin filtros ve todos los pedidos', async () => {
    const pendiente = await crear(MESA_A);
    const preparando = await crear(MESA_A);
    const listo = await crear(MESA_B);
    await avanzar(preparando, 'EN_PREPARACION');
    await avanzar(listo, 'EN_PREPARACION', 'LISTO');

    const r = await cola({}, 'admin');

    expect(r.errors).toBeUndefined();
    expect(idsDe(r)).toEqual([pendiente, preparando, listo]);
  });

  test('CA-4: los estados viejos del REST se filtran como PENDIENTE y EN_PREPARACION', async () => {
    const { rows } = await db.query<{ id: number; estado: string }>(
      `INSERT INTO pedidos (mesa, cliente, estado, total)
       VALUES ('4', 'Cliente REST abierto', 'abierto', 0),
              ('4', 'Cliente REST preparando', 'preparando', 0)
       RETURNING id, estado`
    );
    const abierto = String(rows.find((f) => f.estado === 'abierto')!.id);
    const preparando = String(rows.find((f) => f.estado === 'preparando')!.id);

    const pendientes = await cola({ estado: 'PENDIENTE' });
    expect(pendientes.errors).toBeUndefined();
    expect(pedidosDe(pendientes).find((p) => p.id === abierto)?.estado).toBe('PENDIENTE');

    const enPreparacion = await cola({ estado: 'EN_PREPARACION' });
    expect(enPreparacion.errors).toBeUndefined();
    expect(pedidosDe(enPreparacion).find((p) => p.id === preparando)?.estado).toBe('EN_PREPARACION');
  });

  test('CA-5: mesa 999 devuelve una lista vacía sin error', async () => {
    const r = await cola({ mesaId: 999 });
    expect(r.errors).toBeUndefined();
    expect(idsDe(r)).toEqual([]);
  });

  test('CA-6: anónimo recibe UNAUTHENTICATED y cliente FORBIDDEN', async () => {
    const anonimo = await cola({}, 'anonimo');
    expect(codigoDe(anonimo)).toBe('UNAUTHENTICATED');

    const cliente = await cola({}, 'cliente');
    expect(codigoDe(cliente)).toBe('FORBIDDEN');
  });

  test('CA-7: barista avanza PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO', async () => {
    const id = await crear(MESA_A);

    for (const estado of ['EN_PREPARACION', 'LISTO', 'ENTREGADO'] as const) {
      const r = await cambiar(id, estado);
      expect(r.errors).toBeUndefined();
      expect((r.data as Cambio).cambiarEstadoPedido).toMatchObject({ id, estado });
      expect(await estadoEnBase(id)).toBe(estado);
    }
  });

  test('CA-8: admin cancela un pedido PENDIENTE', async () => {
    const id = await crear(MESA_A);

    const r = await cambiar(id, 'CANCELADO', 'admin');

    expect(r.errors).toBeUndefined();
    expect((r.data as Cambio).cambiarEstadoPedido).toMatchObject({ id, estado: 'CANCELADO' });
    expect(await estadoEnBase(id)).toBe('CANCELADO');
  });

  test('CA-9: cancelar desde EN_PREPARACION, LISTO o ENTREGADO → BAD_USER_INPUT', async () => {
    for (const desde of ['EN_PREPARACION', 'LISTO', 'ENTREGADO'] as const) {
      const id = await enEstado(desde);

      const r = await cambiar(id, 'CANCELADO');

      expect(codigoDe(r)).toBe('BAD_USER_INPUT');
      expect(mensajeDe(r)).toBe(`No se puede pasar un pedido de ${desde} a CANCELADO.`);
      expect(await estadoEnBase(id)).toBe(desde);
    }
  });

  test('CA-10: retroceder, saltear, repetir o salir de un estado terminal → BAD_USER_INPUT', async () => {
    const casos: { desde: EstadoPedido; hacia: EstadoPedido }[] = [
      { desde: 'PENDIENTE', hacia: 'PENDIENTE' },
      { desde: 'PENDIENTE', hacia: 'LISTO' },
      { desde: 'EN_PREPARACION', hacia: 'PENDIENTE' },
      { desde: 'LISTO', hacia: 'EN_PREPARACION' },
      { desde: 'ENTREGADO', hacia: 'LISTO' },
      { desde: 'CANCELADO', hacia: 'PENDIENTE' },
    ];

    for (const { desde, hacia } of casos) {
      const id = await enEstado(desde);

      const r = await cambiar(id, hacia);

      expect(codigoDe(r), `${desde} → ${hacia}`).toBe('BAD_USER_INPUT');
      expect(mensajeDe(r)).toBe(`No se puede pasar un pedido de ${desde} a ${hacia}.`);
      expect(await estadoEnBase(id)).toBe(desde);
    }
  });

  test('CA-11: id inexistente o inválido → NOT_FOUND', async () => {
    for (const id of ['99999', 'abc', '0', '-1']) {
      const r = await cambiar(id, 'EN_PREPARACION');

      expect(codigoDe(r), id).toBe('NOT_FOUND');
      expect(mensajeDe(r)).toBe('Pedido no encontrado.');
    }
  });

  test('CA-12: solo barista y admin; mozo, anónimo y cliente rechazados', async () => {
    const id = await crear(MESA_A);

    const mozo = await cambiar(id, 'EN_PREPARACION', 'mozo');
    expect(codigoDe(mozo)).toBe('FORBIDDEN');

    const anonimo = await cambiar(id, 'EN_PREPARACION', 'anonimo');
    expect(codigoDe(anonimo)).toBe('UNAUTHENTICATED');

    const cliente = await cambiar(id, 'EN_PREPARACION', 'cliente');
    expect(codigoDe(cliente)).toBe('FORBIDDEN');

    const mozoConIdInvalido = await cambiar('99999', 'EN_PREPARACION', 'mozo');
    expect(codigoDe(mozoConIdInvalido)).toBe('FORBIDDEN');

    expect(await estadoEnBase(id)).toBe('PENDIENTE');
  });

  test('CA-13: dos cambios simultáneos → uno gana y el otro BAD_USER_INPUT', async () => {
    const id = await crear(MESA_A);

    const [uno, dos] = await Promise.all([
      cambiar(id, 'EN_PREPARACION'),
      cambiar(id, 'EN_PREPARACION'),
    ]);

    const resultados = [uno, dos];
    const exitosos = resultados.filter((r) => r.errors === undefined);
    const fallidos = resultados.filter((r) => r.errors !== undefined);

    expect(exitosos).toHaveLength(1);
    expect(fallidos).toHaveLength(1);
    expect(codigoDe(fallidos[0]!)).toBe('BAD_USER_INPUT');
    expect((exitosos[0]!.data as Cambio).cambiarEstadoPedido.estado).toBe('EN_PREPARACION');
    expect(await estadoEnBase(id)).toBe('EN_PREPARACION');
  });

  test('CA-15: barista, mozo y admin ven los PENDIENTE de la mesa', async () => {
    const pendiente = await crear(MESA_A);
    const preparando = await crear(MESA_A);
    const pendienteOtraMesa = await crear(MESA_B);
    await cambiar(preparando, 'EN_PREPARACION');

    for (const perfil of ['barista', 'mozo', 'admin'] as const) {
      const r = await ejecutar(PEDIDO_MESA, { id: pendiente }, perfil);

      expect(r.errors).toBeUndefined();
      const pedido = (r.data as { pedido: PedidoConMesa }).pedido;
      expect(pedido.mesa).not.toBeNull();
      expect(pedido.mesa!.pedidos.map((p) => p.id)).toEqual([pendiente]);
    }

    const otra = await ejecutar(PEDIDO_MESA, { id: pendienteOtraMesa }, 'barista');
    expect(otra.errors).toBeUndefined();
    const pedidoOtraMesa = (otra.data as { pedido: PedidoConMesa }).pedido;
    expect(pedidoOtraMesa.mesa).not.toBeNull();
    expect(pedidoOtraMesa.mesa!.pedidos.map((p) => p.id)).toEqual([pendienteOtraMesa]);
  });

  test('CA-16: anónimo y cliente no ven Mesa.pedidos; mesa null y resto visible', async () => {
    const id = await crear(MESA_A);

    const anonimo = await ejecutar(PEDIDO_MESA_SIN_ESTADO, { id }, 'anonimo');
    expect(codigoDe(anonimo)).toBe('UNAUTHENTICATED');
    expect(anonimo.errors?.[0]?.path).toEqual(['pedido', 'mesa', 'pedidos']);
    const pedidoAnonimo = (anonimo.data as { pedido: { id: string; estado: EstadoPedido; mesa: null } }).pedido;
    expect(pedidoAnonimo.id).toBe(id);
    expect(pedidoAnonimo.estado).toBe('PENDIENTE');
    expect(pedidoAnonimo.mesa).toBeNull();

    const cliente = await ejecutar(PEDIDO_MESA_SIN_ESTADO, { id }, 'cliente');
    expect(codigoDe(cliente)).toBe('FORBIDDEN');
    expect(cliente.errors?.[0]?.path).toEqual(['pedido', 'mesa', 'pedidos']);
    const pedidoCliente = (cliente.data as { pedido: { id: string; estado: EstadoPedido; mesa: null } }).pedido;
    expect(pedidoCliente.id).toBe(id);
    expect(pedidoCliente.estado).toBe('PENDIENTE');
    expect(pedidoCliente.mesa).toBeNull();
  });

  test('CA-17: pedidos y cambiarEstadoPedido ya no responden NOT_IMPLEMENTED', async () => {
    const id = await crear(MESA_A);

    const lista = await cola({});
    expect(codigoDe(lista)).not.toBe('NOT_IMPLEMENTED');

    const cambio = await cambiar(id, 'EN_PREPARACION');
    expect(codigoDe(cambio)).not.toBe('NOT_IMPLEMENTED');
  });
});