import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { bloqueado, MAXIMO, registrarFallo, reiniciarIntentos, VENTANA_MS } from '../../src/services/intentos.service';
import { borrarUsuarioDePrueba, crearUsuarioDePrueba, prepararBase } from '../helpers';
import { codigoDeError, contextoDe, ejecutar, type ContextoDePrueba, type Resultado } from './arnes';

/**
 * Spec 008 · login, logout y límite de intentos, probados sobre el resolver
 * (sin HTTP). Las cookies y el CSRF están en sesion-http.test.ts.
 */

const LOGIN = 'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id usuario rol } }';
const LOGOUT = 'mutation Salir { logout }';

const BARISTA = { usuario: 'gql_ses_barista', contrasena: 'Barista-008-segura' };
const MENSAJE_CREDENCIALES = 'Usuario o contraseña incorrectos.';
const MENSAJE_BLOQUEO = 'Demasiados intentos. Probá de nuevo en unos minutos.';

/** Ejecuta `login` con un contexto anónimo nuevo (o el indicado). */
function login(usuario: string, contrasena: string, contexto: ContextoDePrueba = contextoDe('anonimo')) {
  return ejecutar(LOGIN, { u: usuario, c: contrasena }, contexto);
}

function mensajeDeError(resultado: Resultado): unknown {
  return resultado.errors?.[0]?.message;
}

describe('Spec 008 · sesión por GraphQL (resolvers)', () => {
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

  describe('Historia 1 · iniciar sesión', () => {
    test('CA-4: el login correcto devuelve el usuario sin la contraseña ni su hash, e inicia la sesión', async () => {
      const contexto = contextoDe('anonimo');
      const resultado = await login(BARISTA.usuario, BARISTA.contrasena, contexto);

      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.login).toMatchObject({ usuario: BARISTA.usuario, rol: 'BARISTA' });
      const json = JSON.stringify(resultado);
      expect(json).not.toContain('password');
      expect(json).not.toContain('$2');
      expect(contexto.sesion.iniciadas).toHaveLength(1);
      expect(contexto.sesion.iniciadas[0]).toMatchObject({ username: BARISTA.usuario, rol: 'barista' });
    });
  });

  describe('Historia 2 · el error no revela qué falló', () => {
    test('CA-5: contraseña incorrecta → UNAUTHENTICATED con el mensaje genérico y sin sesión', async () => {
      const contexto = contextoDe('anonimo');
      const resultado = await login(BARISTA.usuario, 'incorrecta', contexto);

      expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
      expect(mensajeDeError(resultado)).toBe(MENSAJE_CREDENCIALES);
      expect(resultado.data).toBeNull();
      expect(contexto.sesion.iniciadas).toHaveLength(0);
    });

    test('CA-6: un usuario inexistente recibe exactamente el mismo código y mensaje que CA-5', async () => {
      const malaContrasena = await login(BARISTA.usuario, 'incorrecta');
      const inexistente = await login('no_existe_008', 'incorrecta');

      expect(codigoDeError(inexistente)).toBe(codigoDeError(malaContrasena));
      expect(mensajeDeError(inexistente)).toBe(mensajeDeError(malaContrasena));
      expect(mensajeDeError(inexistente)).toBe(MENSAJE_CREDENCIALES);
    });

    test('CA-7: usuario o contraseña vacíos o demasiado largos dan el mismo error que CA-5', async () => {
      const casos: Array<[string, string]> = [
        ['', BARISTA.contrasena],
        [BARISTA.usuario, ''],
        ['u'.repeat(81), BARISTA.contrasena],
        [BARISTA.usuario, 'c'.repeat(201)],
      ];
      for (const [usuario, contrasena] of casos) {
        reiniciarIntentos();
        const resultado = await login(usuario, contrasena);
        expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
        expect(mensajeDeError(resultado)).toBe(MENSAJE_CREDENCIALES);
      }
    });

    test('CA-7: los intentos con datos inválidos cuentan para el límite', async () => {
      for (let i = 0; i < MAXIMO; i++) {
        const resultado = await login(BARISTA.usuario, 'c'.repeat(201));
        expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
      }

      const resultado = await login(BARISTA.usuario, BARISTA.contrasena);
      expect(codigoDeError(resultado)).toBe('TOO_MANY_REQUESTS');
    });
  });

  describe('Historia 3 · límite por intento, no por petición', () => {
    test('CA-8: tras 5 fallos, el sexto intento (aunque sea correcto) da TOO_MANY_REQUESTS y no crea sesión', async () => {
      for (let i = 0; i < 5; i++) {
        expect(codigoDeError(await login(BARISTA.usuario, `incorrecta-${i}`))).toBe('UNAUTHENTICATED');
      }

      const contexto = contextoDe('anonimo');
      const resultado = await login(BARISTA.usuario, BARISTA.contrasena, contexto);

      expect(codigoDeError(resultado)).toBe('TOO_MANY_REQUESTS');
      expect(mensajeDeError(resultado)).toBe(MENSAJE_BLOQUEO);
      expect(contexto.sesion.iniciadas).toHaveLength(0);
    });

    test('CA-9: 6 alias incorrectos en una petición dan un solo error y cuentan un solo intento', async () => {
      const alias = Array.from(
        { length: 6 },
        (_, i) => `a${i + 1}: login(usuario: "${BARISTA.usuario}", contrasena: "incorrecta-${i + 1}") { id }`
      ).join('\n');
      const operacion = `mutation Alias {\n${alias}\n}`;

      // Si cada petición contara 6 intentos, la segunda ya estaría bloqueada.
      for (let peticion = 1; peticion <= 5; peticion++) {
        const resultado = await ejecutar(operacion);
        expect(resultado.errors).toHaveLength(1);
        expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
        expect(resultado.data).toBeNull();
      }

      // Si contara 0 intentos, la sexta no estaría bloqueada.
      const sexta = await ejecutar(operacion);
      expect(codigoDeError(sexta)).toBe('TOO_MANY_REQUESTS');
    });

    test('CA-10: 5 fallos desde una IP contra cuentas distintas bloquean el sexto contra otra cuenta', async () => {
      const ip = '10.0.0.5';
      for (let i = 0; i < 5; i++) {
        const resultado = await login(`cuenta_${i}_008`, 'incorrecta', contextoDe('anonimo', { ip }));
        expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
      }

      const resultado = await login(BARISTA.usuario, BARISTA.contrasena, contextoDe('anonimo', { ip }));
      expect(codigoDeError(resultado)).toBe('TOO_MANY_REQUESTS');

      // Otra IP no queda bloqueada por esos fallos.
      const otraIp = await login(BARISTA.usuario, BARISTA.contrasena, contextoDe('anonimo', { ip: '10.0.0.6' }));
      expect(otraIp.errors).toBeUndefined();
    });

    test('CA-11: un login correcto reinicia el contador de la cuenta', async () => {
      const ipA = '10.0.1.1';
      for (let i = 0; i < 3; i++) {
        await login(BARISTA.usuario, 'incorrecta', contextoDe('anonimo', { ip: ipA }));
      }
      expect((await login(BARISTA.usuario, BARISTA.contrasena, contextoDe('anonimo', { ip: ipA }))).errors).toBeUndefined();

      // Desde otra IP (para no tocar el límite por IP): con el contador en cero,
      // 4 fallos más todavía no bloquean la cuenta (3 + 4 sí la habrían bloqueado).
      const ipB = '10.0.1.2';
      for (let i = 0; i < 4; i++) {
        await login(BARISTA.usuario, 'incorrecta', contextoDe('anonimo', { ip: ipB }));
      }
      const resultado = await login(BARISTA.usuario, BARISTA.contrasena, contextoDe('anonimo', { ip: ipB }));
      expect(resultado.errors).toBeUndefined();
    });

    test('CA-12: pasada la ventana de 15 minutos, la cuenta bloqueada puede volver a intentar', () => {
      const ahora = 1_000_000;
      for (let i = 0; i < MAXIMO; i++) registrarFallo('cuenta_012', '10.0.2.1', ahora);

      expect(VENTANA_MS).toBe(15 * 60 * 1000);
      expect(bloqueado('cuenta_012', '10.0.2.2', ahora + 1)).toBe(true);
      expect(bloqueado('cuenta_012', '10.0.2.2', ahora + VENTANA_MS + 1)).toBe(false);
      expect(bloqueado('otra_cuenta', '10.0.2.1', ahora + VENTANA_MS + 1)).toBe(false);
    });
  });

  describe('Historia 4 · cerrar sesión', () => {
    test('CA-14: un anónimo puede hacer logout y recibe true (idempotente)', async () => {
      const contexto = contextoDe('anonimo');
      const resultado = await ejecutar(LOGOUT, {}, contexto);

      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.logout).toBe(true);
      expect(contexto.sesion.cerradas).toBe(1);
    });

    test('CA-16: login y logout ya no responden NOT_IMPLEMENTED', async () => {
      const salida = await ejecutar(LOGOUT, {}, contextoDe('barista'));
      const entrada = await login(BARISTA.usuario, BARISTA.contrasena);

      expect(codigoDeError(salida)).not.toBe('NOT_IMPLEMENTED');
      expect(codigoDeError(entrada)).not.toBe('NOT_IMPLEMENTED');
      expect(salida.data?.logout).toBe(true);
      expect(entrada.data?.login).toMatchObject({ usuario: BARISTA.usuario });
    });
  });
});
