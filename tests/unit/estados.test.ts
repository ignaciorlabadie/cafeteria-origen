import { describe, expect, test } from 'vitest';

import { puedeTransicionar } from '../../src/services/estados';
import type { EstadoPedido } from '../../src/tipos';

const ESTADOS: EstadoPedido[] = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'];

describe('Spec 006 · máquina de estados', () => {
  test('CA-14: de los 25 pares, solo 4 transiciones son válidas', () => {
    const validas: string[] = [];

    for (const desde of ESTADOS) {
      for (const hacia of ESTADOS) {
        if (puedeTransicionar(desde, hacia)) validas.push(`${desde}->${hacia}`);
      }
    }

    expect(validas).toEqual([
      'PENDIENTE->EN_PREPARACION',
      'PENDIENTE->CANCELADO',
      'EN_PREPARACION->LISTO',
      'LISTO->ENTREGADO',
    ]);
  });
});