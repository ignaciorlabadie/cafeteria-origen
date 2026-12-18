import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { consultasEjecutadas, reiniciarContador } from '../../src/db';
import { reiniciarIntentos } from '../../src/services/intentos.service';
import { borrarUsuarioDePrueba, crearUsuarioDePrueba, prepararBase } from '../helpers';
import { codigoDeError, crearEjecutor, ejecutar, type Resultado } from './arnes';

/**
 * Spec 012 · Falla 26: máximo 10 alias por operación, contados también
 * dentro de fragmentos, y un login que cuenta intentos y no peticiones.
 */

const MENSAJE = 'La consulta supera la cantidad máxima de alias permitida (10).';

const BARISTA = { usuario: 'gql_alias_barista', contrasena: 'Barista-012-segura' };

const LOGIN_CORRECTO = `mutation Entrar { login(usuario: "${BARISTA.usuario}", contrasena: "${BARISTA.contrasena}") { id } }`;

const enProduccion = crearEjecutor({ entorno: 'production' });

/** `query` con `cantidad` alias de `yo { id }`. */
function consultaConAlias(cantidad: number): string {
  const campos = Array.from({ length: cantidad }, (_, i) => `a${i + 1}: yo { id }`).join(' ');
  return `query ConAlias { ${campos} }`;
}

/** `mutation` con `cantidad` alias de `login` con contraseña incorrecta. */
function loginsConAlias(cantidad: number): string {
  const campos = Array.from(
    { length: cantidad },
    (_, i) => `a${i + 1}: login(usuario: "${BARISTA.usuario}", contrasena: "incorrecta-${i + 1}") { id }`
  ).join('\n');
  return `mutation Alias {\n${campos}\n}`;
}

function mensajes(resultado: Resultado): string[] {
  return (resultado.errors ?? []).map((e) => e.message);
}

function codigos(resultado: Resultado): unknown[] {
  return (resultado.errors ?? []).map((e) => e.extensions?.code);
}

function rechazadaPorAlias(resultado: Resultado): void {
  expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
  expect(mensajes(resultado)).toContain(MENSAJE);
  expect(resultado.data).toBeUndefined();
}

describe('Spec 012 · límite de alias', () => {
  beforeAll(async () => {
    await prepararBase();
    const { res } = await crearUsuarioDePrueba(BARISTA.usuario, BARISTA.contrasena, 'barista');
    expect(res.status).toBe(200);
  });

  afterAll(async () => {
    await borrarUsuarioDePrueba(BARISTA.usuario);
  });

  beforeEach(() => {
    reiniciarIntentos();
  });

  describe('Historia 1 · una operación con demasiados alias no se ejecuta', () => {
    test('CA-1: query Once se rechaza con GRAPHQL_VALIDATION_FAILED, mensaje fijo y sin data', async () => {
      const resultado = await ejecutar(consultaConAlias(11), {}, 'cliente');

      expect(resultado.errors).toHaveLength(1);
      expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(resultado.errors?.[0].message).toBe(MENSAJE);
      expect(resultado.data).toBeUndefined();
    });

    test('CA-2: 11 alias de login no ejecutan ninguna consulta SQL', async () => {
      reiniciarContador();

      await ejecutar(loginsConAlias(11));

      expect(consultasEjecutadas()).toBe(0);
    });

    test('CA-3: los alias escondidos en un fragmento cuentan cada vez que se usa', async () => {
      const resultado = await ejecutar(
        `
        query ConFragmento { x: yo { ...Cinco } y: yo { ...Cinco } }
        fragment Cinco on Usuario { b1: id b2: id b3: id b4: id b5: id }
        `,
        {},
        'cliente'
      );

      rechazadaPorAlias(resultado);
    });

    test('CA-4: 6 operaciones con 11 alias de login no cuentan intentos y después el login correcto entra', async () => {
      for (let peticion = 1; peticion <= 6; peticion++) {
        rechazadaPorAlias(await ejecutar(loginsConAlias(11)));
      }

      const entrada = await ejecutar(LOGIN_CORRECTO);
      expect(entrada.errors).toBeUndefined();
      expect(entrada.data?.login).toBeTruthy();
    });

    test('CA-5: 1000 alias se rechazan en menos de 1 segundo', async () => {
      const operacion = consultaConAlias(1000);

      const inicio = performance.now();
      const resultado = await ejecutar(operacion, {}, 'cliente');
      const duracion = performance.now() - inicio;

      rechazadaPorAlias(resultado);
      expect(duracion).toBeLessThan(1000);
    });
  });

  describe('Historia 2 · las operaciones normales no se ven afectadas', () => {
    test('CA-6: query Diez no tiene errores de validación', async () => {
      const resultado = await ejecutar(consultaConAlias(10), {}, 'cliente');

      expect(codigos(resultado)).not.toContain('GRAPHQL_VALIDATION_FAILED');
      expect(resultado.errors).toBeUndefined();
    });

    test('CA-7: el mismo campo repetido 20 veces sin alias no se rechaza', async () => {
      const campos = Array.from({ length: 20 }, () => 'yo { id }').join(' ');
      const resultado = await ejecutar(`query SinAlias { ${campos} }`, {}, 'cliente');

      expect(resultado.errors).toBeUndefined();
    });

    test('CA-8: en producción el mensaje de alias se mantiene', async () => {
      const resultado = await enProduccion(consultaConAlias(11), {}, 'cliente');

      expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(resultado.errors?.[0].message).toBe(MENSAJE);
    });
  });

  describe('Historia 3 · el login cuenta intentos, no peticiones', () => {
    test('CA-9: 5 peticiones de 10 alias incorrectos cuentan 5 intentos y la 6.ª responde TOO_MANY_REQUESTS', async () => {
      for (let peticion = 1; peticion <= 5; peticion++) {
        const resultado = await ejecutar(loginsConAlias(10));
        expect(resultado.errors).toHaveLength(1);
        expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
      }

      const bloqueada = await ejecutar(LOGIN_CORRECTO);
      expect(codigoDeError(bloqueada)).toBe('TOO_MANY_REQUESTS');
    });
  });
});
