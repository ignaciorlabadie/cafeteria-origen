import fs from 'fs';
import path from 'path';
import { beforeAll, describe, expect, test } from 'vitest';
import {
  buildClientSchema,
  buildSchema,
  getIntrospectionQuery,
  isEnumType,
  isInputObjectType,
  isObjectType,
  type GraphQLNamedType,
  type GraphQLSchema,
  type IntrospectionQuery,
} from 'graphql';

import * as db from '../../src/db';
import { prepararBase } from '../helpers';
import { codigoDeError, crearEjecutor, ejecutar } from './arnes';

/** SDL de referencia: el primer bloque ```graphql de la spec (sección Contrato). */
function contratoDeLaSpec(): GraphQLSchema {
  const ruta = path.join(__dirname, '..', '..', 'specs', '001-esquema-base', 'spec.md');
  const spec = fs.readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n');
  const bloque = /```graphql\n([\s\S]*?)```/.exec(spec);
  if (!bloque) throw new Error('La spec no tiene el bloque ```graphql del contrato');
  return buildSchema(bloque[1]);
}

/** Descripción comparable de un tipo: campos, argumentos, valores e inputs. */
function firma(tipo: GraphQLNamedType): string[] {
  if (isEnumType(tipo)) return tipo.getValues().map((v) => v.name);
  if (isInputObjectType(tipo)) {
    return Object.values(tipo.getFields()).map((c) => `${c.name}: ${String(c.type)}`);
  }
  if (isObjectType(tipo)) {
    return Object.values(tipo.getFields()).map((c) => {
      const args = c.args.map((a) => `${a.name}: ${String(a.type)}`).join(', ');
      return `${c.name}(${args}): ${String(c.type)}`;
    });
  }
  return [];
}

function tiposPropios(esquema: GraphQLSchema): GraphQLNamedType[] {
  return Object.values(esquema.getTypeMap()).filter((t) => !t.name.startsWith('__'));
}

describe('Spec 001 · esquema publicado (resolvers)', () => {
  let publicado: GraphQLSchema;

  beforeAll(async () => {
    await prepararBase();
    const introspeccion = await ejecutar(getIntrospectionQuery());
    expect(introspeccion.errors).toBeUndefined();
    publicado = buildClientSchema(introspeccion.data as unknown as IntrospectionQuery);
  });

  test('CA-2: el esquema publicado contiene todo el contrato de la spec, con la misma nulabilidad', () => {
    const contrato = contratoDeLaSpec();

    for (const tipo of tiposPropios(contrato)) {
      const enServidor = publicado.getType(tipo.name);
      expect(enServidor, `falta el tipo ${tipo.name}`).toBeDefined();
      if (!enServidor) continue;

      const esperado = firma(tipo);
      const real = firma(enServidor);
      for (const campo of esperado) {
        expect(real, `${tipo.name}: falta o cambió «${campo}»`).toContain(campo);
      }
    }
  });

  test('CA-2: el esquema no agrega operaciones fuera del contrato (salvo las de test)', () => {
    const contrato = contratoDeLaSpec();
    const extrasDeTest = ['resetear(): Boolean!', 'sembrar(): Boolean!'];

    for (const raiz of ['Query', 'Mutation']) {
      const esperado = firma(contrato.getType(raiz) as GraphQLNamedType);
      const real = firma(publicado.getType(raiz) as GraphQLNamedType);
      const sobrantes = real.filter((c) => !esperado.includes(c) && !extrasDeTest.includes(c));
      expect(sobrantes, `${raiz} tiene operaciones fuera del contrato`).toEqual([]);
    }
  });

  test('CA-4: pedir un campo inexistente da GRAPHQL_VALIDATION_FAILED y no ejecuta nada', async () => {
    const resultado = await ejecutar('query Inexistente { campoQueNoExiste }');
    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.data).toBeUndefined();
  });

  test('CA-14: una query sin spec (pedido) responde NOT_IMPLEMENTED sin stack', async () => {
    const resultado = await ejecutar('query PedidoX { pedido(id: "1") { id } }');
    const error = resultado.errors?.[0];
    expect(error?.extensions?.code).toBe('NOT_IMPLEMENTED');
    expect(error?.message).toBe('Esta operación todavía no está disponible.');
    expect(error?.extensions?.stacktrace).toBeUndefined();
  });

  test('CA-14: una mutación sin spec (cambiarEstadoPedido) responde NOT_IMPLEMENTED', async () => {
    const resultado = await ejecutar(
      'mutation Avanzar($id: ID!) { cambiarEstadoPedido(id: $id, estado: LISTO) { id } }',
      { id: '1' },
      'admin'
    );
    expect(codigoDeError(resultado)).toBe('NOT_IMPLEMENTED');
  });

  test('CA-22: yo devuelve null para anónimo y el rol en mayúsculas para cada perfil', async () => {
    const consulta = 'query Yo { yo { id usuario rol } }';

    expect((await ejecutar(consulta, {}, 'anonimo')).data).toEqual({ yo: null });
    expect((await ejecutar(consulta, {}, 'cliente')).data).toEqual({
      yo: { id: '101', usuario: 'cliente_prueba', rol: 'CLIENTE' },
    });
    expect((await ejecutar(consulta, {}, 'barista')).data).toEqual({
      yo: { id: '102', usuario: 'barista_prueba', rol: 'BARISTA' },
    });
    expect((await ejecutar(consulta, {}, 'admin')).data).toEqual({
      yo: { id: '103', usuario: 'admin_prueba', rol: 'ADMIN' },
    });
  });
});

describe('Spec 001 · mutaciones solo para test', () => {
  beforeAll(async () => {
    await prepararBase();
  });

  async function contar(tabla: 'pedidos' | 'pedido_items' | 'comentarios' | 'productos'): Promise<number> {
    const { rows } = await db.query<{ total: string }>(`SELECT COUNT(*) AS total FROM ${tabla}`);
    return Number(rows[0].total);
  }

  test('CA-19: resetear borra pedidos, ítems y reseñas y devuelve true', async () => {
    const { rows } = await db.query<{ id: number }>(
      "INSERT INTO pedidos (mesa, cliente, total) VALUES ('4', 'Prueba 001', 100) RETURNING id"
    );
    await db.query(
      'INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario) VALUES ($1, 1, 1, 100)',
      [rows[0].id]
    );
    await db.query("INSERT INTO comentarios (autor, texto, calificacion) VALUES ('Prueba', 'Rico', 5)");

    const resultado = await ejecutar('mutation Resetear { resetear }');

    expect(resultado.errors).toBeUndefined();
    expect(resultado.data).toEqual({ resetear: true });
    expect(await contar('pedidos')).toBe(0);
    expect(await contar('pedido_items')).toBe(0);
    expect(await contar('comentarios')).toBe(0);
  });

  test('CA-20: sembrar deja el catálogo de 20 productos y no duplica si se repite', async () => {
    const primera = await ejecutar('mutation Sembrar { sembrar }');
    expect(primera.data).toEqual({ sembrar: true });
    expect(await contar('productos')).toBe(20);

    const segunda = await ejecutar('mutation Sembrar { sembrar }');
    expect(segunda.data).toEqual({ sembrar: true });
    expect(await contar('productos')).toBe(20);
  });

  test('CA-21: fuera de test, resetear y sembrar no existen en el esquema', async () => {
    for (const entorno of ['development', 'production']) {
      const ejecutarFueraDeTest = crearEjecutor({ entorno });

      const reset = await ejecutarFueraDeTest('mutation Resetear { resetear }');
      expect(codigoDeError(reset), `${entorno}: resetear`).toBe('GRAPHQL_VALIDATION_FAILED');

      const sembrar = await ejecutarFueraDeTest('mutation Sembrar { sembrar }');
      expect(codigoDeError(sembrar), `${entorno}: sembrar`).toBe('GRAPHQL_VALIDATION_FAILED');
    }
  });
});
