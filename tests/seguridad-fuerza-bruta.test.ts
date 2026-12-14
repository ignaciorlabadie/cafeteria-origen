/**
 * =============================================================================
 * BATERÍA DE TESTS DE SEGURIDAD — fuerza bruta (archivo aislado)
 * =============================================================================
 *
 * Este test va SOLO en su propio archivo a propósito: el rate limiting es un
 * contador en memoria del proceso de Node. Si compartiera proceso con los
 * demás tests de seguridad, el bloqueo por IP que se prueba acá terminaría
 * bloqueando los logins de esa misma suite (y los resultados serían
 * inconsistentes).
 *
 * Vitest aísla cada archivo en su propio módulo, así que este
 * archivo tiene su propio estado de rate limiting.
 * =============================================================================
 */

import { test, beforeAll as before, afterAll as after, describe } from 'vitest';
import assert from 'node:assert/strict';
import request from 'supertest';

import { app, prepararBase, crearUsuarioDePrueba, limpiarDatosDePrueba } from './helpers';

const LOGIN = 'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id usuario rol } }';

type GraphqlPost = {
  post: (url: string) => GraphqlSet;
};
type GraphqlSet = {
  set: (k: string, v: string) => GraphqlSend;
};
type GraphqlSend = {
  send: (body: string) => Promise<request.Response>;
};

function graphqlLogin(cliente: GraphqlPost, username: string, password: string) {
  return cliente
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .send(JSON.stringify({ query: LOGIN, variables: { u: username, c: password } }));
}

function codigoDeError(res: request.Response): unknown {
  return res.body?.errors?.[0]?.extensions?.code;
}

describe('Seguridad · Fuerza bruta', () => {
  before(async () => {
    await prepararBase();
  });

  after(async () => {
    // Borra los usuarios de prueba para no dejar basura en la base.
    await limpiarDatosDePrueba();
  });

  test('el login bloquea o limita los intentos repetidos', async () => {
    await crearUsuarioDePrueba('sec_brute', 'Sec_Clave_2024!', 'barista');

    const INTENTOS = 10;
    let bloqueado = false;
    let codigoBloqueo: unknown = null;

    for (let i = 0; i < INTENTOS; i++) {
      const res = await graphqlLogin(request(app), 'sec_brute', `intento-fallido-${i}`);

      if (codigoDeError(res) === 'TOO_MANY_REQUESTS') {
        bloqueado = true;
        codigoBloqueo = codigoDeError(res);
        break;
      }
    }

    assert.ok(
      bloqueado,
      `La API aceptó ${INTENTOS} intentos de login fallidos seguidos sin bloquear ni limitar nada ` +
        '(fuerza bruta ilimitada). Aplicá rate limiting sobre el login de GraphQL.'
    );
    assert.ok(
      codigoBloqueo === 'TOO_MANY_REQUESTS',
      `El bloqueo respondió ${codigoBloqueo}; se espera TOO_MANY_REQUESTS.`
    );
  });

  test('el login correcto sigue bloqueado después de un bloqueo (rate limiting no distingue)', async () => {
    const res = await graphqlLogin(request(app), 'sec_brute', 'Sec_Clave_2024!');

    assert.equal(
      codigoDeError(res),
      'TOO_MANY_REQUESTS',
      'El login con contraseña correcta no está bloqueado después del rate limiting: el límite debería aplicarse sin importar la contraseña.'
    );
  });
});
