import { beforeAll, describe, expect, test } from 'vitest';
import * as db from '../../src/db';
import { prepararBase } from '../helpers';
import { ejecutar } from './arnes';

type Resultado = Awaited<ReturnType<typeof ejecutar>>;
type Pedido = {
  id: string;
  estado: string;
  total: number;
  creadoEn: string;
  mesa: { numero: number } | null;
  items: { cantidad: number; subtotal: number; producto: { nombre: string } }[];
};

const CREAR = `mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id }
}`;
const SEGUIR = `query Seguir($id: ID!) {
  pedido(id: $id) {
    id estado total creadoEn
    mesa { numero }
    items { cantidad subtotal producto { nombre } }
  }
}`;
const ESPRESSO = 'Espresso Pocillo Colombia';
const MESA = 5;

let idEspresso = 0;

const crear = async (): Promise<string> => {
  const r = await ejecutar(
    CREAR,
    { input: { mesaId: MESA, items: [{ productoId: String(idEspresso), cantidad: 2 }] } },
    'anonimo'
  );
  expect(r.errors).toBeUndefined();
  return (r.data as { crearPedido: { id: string } }).crearPedido.id;
};

const seguir = (id: string): Promise<Resultado> => ejecutar(SEGUIR, { id }, 'anonimo');
const pedidoDe = (r: Resultado) => (r.data as { pedido?: Pedido | null } | undefined)?.pedido;
const codigoDe = (r: Resultado) => r.errors?.[0]?.extensions?.code;

describe('Spec 005 · Seguir un pedido', () => {
  beforeAll(async () => {
    await prepararBase();
    const { rows } = await db.query<{ id: number; nombre: string }>(
      'SELECT id, nombre FROM productos WHERE nombre = ANY($1::text[])',
      [[ESPRESSO]]
    );
    idEspresso = rows.find((f) => f.nombre === ESPRESSO)!.id;
  });

  test('CA-1: anónimo consulta el pedido recién creado en la mesa 5 → PENDIENTE', async () => {
    const id = await crear();
    const r = await seguir(id);
    expect(r.errors).toBeUndefined();
    const p = pedidoDe(r)!;
    expect(p).toMatchObject({ id, estado: 'PENDIENTE', total: 11480, mesa: { numero: MESA } });
    expect(p.items).toEqual([
      { cantidad: 2, subtotal: 11480, producto: { nombre: ESPRESSO } },
    ]);
    expect(p.creadoEn).toBe(new Date(p.creadoEn).toISOString());
  });

  test('CA-2: un estado cambiado en la base se refleja al volver a consultar', async () => {
    const id = await crear();
    await db.query("UPDATE pedidos SET estado = 'EN_PREPARACION' WHERE id = $1", [Number(id)]);
    const p = pedidoDe(await seguir(id))!;
    expect(p.estado).toBe('EN_PREPARACION');
  });

  test('CA-3: pedido de la REST (abierto, sin mesa_id) → PENDIENTE y mesa null', async () => {
    const { rows } = await db.query<{ id: number }>(
      "INSERT INTO pedidos (mesa, cliente, estado) VALUES ('4', 'Cliente REST', 'abierto') RETURNING id"
    );
    const p = pedidoDe(await seguir(String(rows[0].id)))!;
    expect(p.estado).toBe('PENDIENTE');
    expect(p.mesa).toBeNull();
    expect(p.items).toEqual([]);
    expect(p.total).toBe(0);
  });

  test('CA-4: id inexistente o inválido → null sin error', async () => {
    for (const id of ['99999', 'abc', '0']) {
      const r = await seguir(id);
      expect(r.errors).toBeUndefined();
      expect(pedidoDe(r)).toBeNull();
    }
  });

  test('CA-5: pedido ya no responde NOT_IMPLEMENTED', async () => {
    const r = await seguir(await crear());
    expect(codigoDe(r)).not.toBe('NOT_IMPLEMENTED');
  });

  test('CA-6: el tipo Pedido no expone datos personales', async () => {
    const r = await ejecutar('query TipoPedido { __type(name: "Pedido") { fields { name } } }');
    expect(r.errors).toBeUndefined();
    const tipo = (r.data as { __type: { fields: { name: string }[] } }).__type;
    expect(tipo.fields.map((f) => f.name).sort()).toEqual([
      'creadoEn', 'estado', 'id', 'items', 'mesa', 'total',
    ]);
  });

  test('CA-7: anónimo pide mesa.pedidos → UNAUTHENTICATED y mesa null', async () => {
    const id = await crear();
    const r = await ejecutar(
      `query MesaPedidos($id: ID!) {
        pedido(id: $id) {
          id
          estado
          mesa { numero pedidos { id } }
        }
      }`,
      { id },
      'anonimo'
    );

    expect(codigoDe(r)).toBe('UNAUTHENTICATED');
    const p = pedidoDe(r)!;
    expect(p.id).toBe(id);
    expect(p.estado).toBe('PENDIENTE');
    expect(p.mesa).toBeNull();
  });
});