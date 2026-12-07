import { describe, expect, test } from 'vitest';
import { getIntrospectionQuery } from 'graphql';

import { consultasEjecutadas, query, reiniciarContador } from '../../src/db';
import { codigoDeError, ejecutar, type Resultado } from './arnes';

/**
 * Spec 013 · Falla 27: profundidad máxima 6, validada antes de ejecutar.
 * Profundidad según graphql-depth-limit: los campos raíz valen 0.
 */

const MENSAJE = 'La consulta supera la profundidad máxima permitida (6).';

const SEIS = 'query Seis { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { numero } } } } } } }';
const SIETE =
  'query Siete { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } }';

function codigos(resultado: Resultado): unknown[] {
  return (resultado.errors ?? []).map((e) => e.extensions?.code);
}

async function cantidadDePedidos(): Promise<number> {
  const { rows } = await query<{ cantidad: string }>('SELECT COUNT(*) AS cantidad FROM pedidos');
  return Number(rows[0].cantidad);
}

/** Consulta que alterna mesa { … } y pedidos { … } hasta la profundidad pedida. */
function consultaDeProfundidad(profundidad: number): string {
  let cuerpo = 'id';
  for (let nivel = profundidad; nivel >= 1; nivel--) {
    cuerpo = `${nivel % 2 === 1 ? 'mesa' : 'pedidos'} { ${cuerpo} }`;
  }
  return `query Profunda { pedido(id: "1") { ${cuerpo} } }`;
}

describe('Spec 013 · consultas demasiado profundas', () => {
  test('CA-1: query Siete se rechaza con GRAPHQL_VALIDATION_FAILED, mensaje fijo y sin data', async () => {
    const resultado = await ejecutar(SIETE);

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.errors?.[0].message).toBe(MENSAJE);
    expect(resultado.data).toBeUndefined();
  });

  test('CA-2: query Siete no ejecuta ninguna consulta SQL', async () => {
    reiniciarContador();

    await ejecutar(SIETE, {}, 'admin');

    expect(consultasEjecutadas()).toBe(0);
  });

  test('CA-3: la profundidad escondida en fragmentos también se rechaza', async () => {
    const resultado = await ejecutar(`
      query ConFragmento { pedido(id: "1") { mesa { pedidos { mesa { ...Resto } } } } }
      fragment Resto on Mesa { pedidos { mesa { pedidos { id } } } }
    `);

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.errors?.[0].message).toBe(MENSAJE);
  });

  test('CA-4: una mutación de profundidad 7 se rechaza y no crea pedidos', async () => {
    const antes = await cantidadDePedidos();

    const resultado = await ejecutar(
      `mutation Profunda($input: NuevoPedidoInput!) {
        crearPedido(input: $input) { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } }
      }`,
      { input: { mesaId: 1, items: [{ productoId: '1', cantidad: 1 }] } },
      'cliente'
    );

    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.errors?.[0].message).toBe(MENSAJE);
    expect(await cantidadDePedidos()).toBe(antes);
  });

  test('CA-5: una consulta de profundidad 100 se rechaza en menos de 1 segundo', async () => {
    const inicio = performance.now();

    const resultado = await ejecutar(consultaDeProfundidad(100));

    expect(performance.now() - inicio).toBeLessThan(1000);
    expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(resultado.errors?.[0].message).toBe(MENSAJE);
  });
});

describe('Spec 013 · consultas dentro del límite', () => {
  test('CA-6: query Seis no tiene errores de validación', async () => {
    const resultado = await ejecutar(SEIS, {}, 'admin');

    expect(codigos(resultado)).not.toContain('GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-7: la introspección completa no se rechaza por profundidad', async () => {
    const resultado = await ejecutar(getIntrospectionQuery());

    expect(resultado.errors).toBeUndefined();
  });
});
