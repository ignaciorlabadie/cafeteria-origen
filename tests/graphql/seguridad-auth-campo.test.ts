import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { prepararBase } from '../helpers';
import { ejecutar, type Perfil } from './arnes';

type Resultado = Awaited<ReturnType<typeof ejecutar>>;

const CREAR = `mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado mesa { numero } }
}`;
const PEDIDO_MESA = `query PedidoMesa($id: ID!, $estado: EstadoPedido) {
  pedido(id: $id) {
    id
    estado
    mesa { numero pedidos(estado: $estado) { id } }
  }
}`;
const PEDIDOS = `query Pedidos($mesaId: Int) { pedidos(mesaId: $mesaId) { id } }`;
const CAMBIAR = `mutation CambiarEstado($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}`;
const RESETEAR = 'mutation Resetear { resetear }';

const ESPRESSO = 'Espresso Pocillo Colombia';
const MESA = 3;
let idEspresso = 0;

const crear = async (): Promise<string> => {
  const r = await ejecutar(
    CREAR,
    { input: { mesaId: MESA, items: [{ productoId: String(idEspresso), cantidad: 1 }] } },
    'anonimo'
  );
  expect(r.errors).toBeUndefined();
  return (r.data as { crearPedido: { id: string } }).crearPedido.id;
};

const codigoDe = (r: Resultado): unknown => r.errors?.[0]?.extensions?.code;
const idsDe = (r: Resultado): string[] =>
  ((r.data as { pedidos?: { id: string }[] } | undefined)?.pedidos ?? []).map((p) => p.id);

describe('Spec 016 · Autorización por campo (falla 30)', () => {
  beforeAll(async () => {
    await prepararBase();
    const { rows } = await db.query<{ id: number }>('SELECT id FROM productos WHERE nombre = $1', [
      ESPRESSO,
    ]);
    idEspresso = rows[0].id;
  });

  beforeEach(async () => {
    const r = await ejecutar(RESETEAR);
    expect(r.errors).toBeUndefined();
  });

  test('CA-1: anónimo en pedido.mesa.pedidos → UNAUTHENTICATED, mesa null y resto visible', async () => {
    const id = await crear();
    const r = await ejecutar(PEDIDO_MESA, { id }, 'anonimo');

    expect(codigoDe(r)).toBe('UNAUTHENTICATED');
    expect(r.errors?.[0]?.path).toEqual(['pedido', 'mesa', 'pedidos']);
    const pedido = (r.data as { pedido: { id: string; estado: string; mesa: null } }).pedido;
    expect(pedido).toMatchObject({ id, estado: 'PENDIENTE', mesa: null });
    expect(JSON.stringify(r)).not.toMatch(/"pedidos":\s*\[/); // CA-8: no filtra ids
  });

  test('CA-2: cliente en pedido.mesa.pedidos → FORBIDDEN, mesa null y resto visible', async () => {
    const id = await crear();
    const r = await ejecutar(PEDIDO_MESA, { id }, 'cliente');

    expect(codigoDe(r)).toBe('FORBIDDEN');
    expect(r.errors?.[0]?.path).toEqual(['pedido', 'mesa', 'pedidos']);
    const pedido = (r.data as { pedido: { id: string; estado: string; mesa: null } }).pedido;
    expect(pedido).toMatchObject({ id, estado: 'PENDIENTE', mesa: null });
    expect(JSON.stringify(r)).not.toMatch(/"pedidos":\s*\[/);
  });

  test('CA-3: barista, mozo y admin ven la cola de la mesa (mismos ids que pedidos(mesaId))', async () => {
    const id = await crear();
    for (const perfil of ['barista', 'mozo', 'admin'] as Perfil[]) {
      const porCampo = await ejecutar(PEDIDO_MESA, { id, estado: 'PENDIENTE' }, perfil);
      expect(porCampo.errors).toBeUndefined();
      const idsCampo = (
        (porCampo.data as { pedido: { mesa: { pedidos: { id: string }[] } } }).pedido.mesa.pedidos
      ).map((p) => p.id);

      const porRaiz = await ejecutar(PEDIDOS, { mesaId: MESA }, perfil);
      expect(porRaiz.errors).toBeUndefined();
      expect(idsCampo).toEqual(idsDe(porRaiz));
    }
  });

  test('CA-4: raíz pedidos → anónimo UNAUTHENTICATED, cliente FORBIDDEN', async () => {
    const anonimo = await ejecutar(PEDIDOS, {}, 'anonimo');
    expect(codigoDe(anonimo)).toBe('UNAUTHENTICATED');
    const cliente = await ejecutar(PEDIDOS, {}, 'cliente');
    expect(codigoDe(cliente)).toBe('FORBIDDEN');
  });

  test('CA-5: con filtro estado el error del campo sigue siendo de autorización', async () => {
    const id = await crear();
    const anonimo = await ejecutar(PEDIDO_MESA, { id, estado: 'PENDIENTE' }, 'anonimo');
    expect(codigoDe(anonimo)).toBe('UNAUTHENTICATED');
    const cliente = await ejecutar(PEDIDO_MESA, { id, estado: 'PENDIENTE' }, 'cliente');
    expect(codigoDe(cliente)).toBe('FORBIDDEN');
  });

  test('CA-6: cambiarEstadoPedido exige barista/admin', async () => {
    const id = await crear();
    expect(codigoDe(await ejecutar(CAMBIAR, { id, estado: 'EN_PREPARACION' }, 'anonimo'))).toBe(
      'UNAUTHENTICATED'
    );
    expect(codigoDe(await ejecutar(CAMBIAR, { id, estado: 'EN_PREPARACION' }, 'cliente'))).toBe(
      'FORBIDDEN'
    );
    expect(codigoDe(await ejecutar(CAMBIAR, { id, estado: 'EN_PREPARACION' }, 'mozo'))).toBe(
      'FORBIDDEN'
    );
  });
  test('CA-7: check-security define el control GQL-13 para Mesa.pedidos', () => {
    const fuente = readFileSync(
      resolve(__dirname, '..', '..', 'scripts', 'check-security.ts'),
      'utf8'
    );
    expect(fuente).toContain("id: 'GQL-13'");
    expect(fuente).toContain("archivos: ['src/graphql/resolvers/Mesa.ts']");
  });
});