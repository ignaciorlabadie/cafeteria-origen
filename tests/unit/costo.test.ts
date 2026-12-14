import { describe, expect, test } from 'vitest';
import { buildSchema, parse } from 'graphql';
import type { OperationDefinitionNode } from 'graphql';
import fs from 'fs';
import path from 'path';
import { calcularCosto } from '../../src/graphql/seguridad';

const sdl = fs.readFileSync(path.join(__dirname, '../../src/graphql/schema.graphql'), 'utf8');
const esquema = buildSchema(sdl);

function costoDe(operacion: string, variables: Record<string, unknown> = {}): number {
  const documento = parse(operacion);
  const operacionDef = documento.definitions[0] as OperationDefinitionNode;
  return calcularCosto(esquema, documento, operacionDef, variables);
}

describe('calcularCosto — tabla de costos de la spec 014', () => {
  test('CatalogoSitio: productos(filtro) { id nombre tipo tamanio precio variedad { nombre } } → 100', () => {
    expect(
      costoDe(`query CatalogoSitio {
        productos(filtro: {}) {
          id nombre tipo tamanio precio variedad { nombre }
        }
      }`)
    ).toBe(100);
  });

  test('ResenasSitio: resenas { id autor texto puntaje } → 50', () => {
    expect(costoDe('query ResenasSitio { resenas { id autor texto puntaje } }')).toBe(50);
  });

  test('ColaBarra: 2 alias de pedidos(estado) con mesa e items → 4200', () => {
    expect(
      costoDe(`query ColaBarra {
        a: pedidos(estado: PENDIENTE) { mesa { numero } items { cantidad producto { nombre } } }
        b: pedidos(estado: EN_PREPARACION) { mesa { numero } items { cantidad producto { nombre } } }
      }`)
    ).toBe(4200);
  });

  test('010 CA-1: pedidos { mesa { numero } items { producto { nombre precio } } } → 2100', () => {
    expect(
      costoDe(`query {
        pedidos {
          mesa { numero }
          items { cantidad producto { nombre precio } }
        }
      }`)
    ).toBe(2100);
  });

  test('Limite99: pedidos(limit: 99) { mesa { pedidos(limit: 99) { id } } } → 9999', () => {
    expect(
      costoDe('query Limite99 { pedidos(limit: 99) { mesa { pedidos(limit: 99) { id } } } }')
    ).toBe(9999);
  });

  test('Limite100: pedidos(limit: 100) { mesa { pedidos(limit: 100) { id } } } → 10200', () => {
    expect(
      costoDe('query Limite100 { pedidos(limit: 100) { mesa { pedidos(limit: 100) { id } } } }')
    ).toBe(10200);
  });

  test('Cara: pedidos(limit: 100) { mesa { pedidos(limit: 100) { items { producto { nombre } } } } } → 410200', () => {
    expect(
      costoDe(
        'query Cara { pedidos(limit: 100) { mesa { pedidos(limit: 100) { items { producto { nombre } } } } } }'
      )
    ).toBe(410200);
  });

  test('Variables: limit 100 por variable → 10200; limit 99 → 9999', () => {
    expect(
      costoDe(
        'query L($n: Int) { pedidos(limit: $n) { mesa { pedidos(limit: $n) { id } } } }',
        { n: 100 }
      )
    ).toBe(10200);
    expect(
      costoDe(
        'query L($n: Int) { pedidos(limit: $n) { mesa { pedidos(limit: $n) { id } } } }',
        { n: 99 }
      )
    ).toBe(9999);
  });

  test('Fragmento con nombre: pedidos(limit: 100) { ...P } fragment P → 10200', () => {
    expect(
      costoDe(`query {
        pedidos(limit: 100) { ...P }
      }
      fragment P on Pedido {
        mesa { pedidos(limit: 100) { id } }
      }`)
    ).toBe(10200);
  });

  test('Fragmento en línea: pedidos(limit: 100) { ... on Pedido { mesa { pedidos(limit: 100) { id } } } } → 10200', () => {
    expect(
      costoDe(`query {
        pedidos(limit: 100) {
          ... on Pedido {
            mesa { pedidos(limit: 100) { id } }
          }
        }
      }`)
    ).toBe(10200);
  });

  test('Mutación cara: crearPedido con mesa { pedidos(limit: 100) { mesa { pedidos(limit: 100) { id } } } } → 10202', () => {
    expect(
      costoDe(`mutation Cara($input: NuevoPedidoInput!) {
        crearPedido(input: $input) {
          mesa { pedidos(limit: 100) { mesa { pedidos(limit: 100) { id } } } }
        }
      }`)
    ).toBe(10202);
  });
});
