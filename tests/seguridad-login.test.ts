/**
 * =============================================================================
 * BATERÍA DE TESTS DE SEGURIDAD — login (archivo aislado)
 * =============================================================================
 *
 * Estos tests provocan LOGINS FALLIDOS a propósito (para intentar el bypass
 * por SQL y para comparar los mensajes de error). Por eso van en su propio
 * archivo: el rate limiting cuenta los intentos fallidos y, si compartieran
 * proceso con el resto de la suite, el bloqueo terminaría impediendo los
 * logins de los demás tests y los resultados serían inconsistentes.
 *
 * Vitest aísla cada archivo en su propio módulo, así que este
 * archivo tiene su propio estado de rate limiting.
 * =============================================================================
 */

import { test, beforeAll as before, afterAll as after, describe } from 'vitest';
import assert from 'node:assert/strict';
import request from 'supertest';

import {
  app,
  agente,
  prepararBase,
  crearUsuarioDePrueba,
  limpiarDatosDePrueba,
} from './helpers';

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

function mensajeDeError(res: request.Response): string {
  return res.body?.errors?.[0]?.message ?? '';
}

describe('Seguridad · Login', () => {
  before(async () => {
    await prepararBase();
  });

  after(async () => {
    // Borra los usuarios de prueba para no dejar basura en la base.
    await limpiarDatosDePrueba();
  });

  test('los mensajes de login son genéricos (sin enumeración de usuarios)', async () => {
    await crearUsuarioDePrueba('sec_enum', 'Sec_Clave_2024!', 'barista');

    const inexistente = await graphqlLogin(request(app), 'usuario-que-no-existe-xyz', 'x');
    const contraseñaIncorrecta = await graphqlLogin(request(app), 'sec_enum', 'contraseña-equivocada');

    assert.equal(
      mensajeDeError(inexistente),
      mensajeDeError(contraseñaIncorrecta),
      `Los mensajes distinguen entre "usuario inexistente" (${mensajeDeError(inexistente)}) y ` +
        `"contraseña incorrecta" (${mensajeDeError(contraseñaIncorrecta)}): permite enumerar usuarios.`
    );
    assert.equal(
      codigoDeError(inexistente),
      'UNAUTHENTICATED',
      'El login con usuario inexistente no responde UNAUTHENTICATED.'
    );
    assert.equal(
      codigoDeError(contraseñaIncorrecta),
      'UNAUTHENTICATED',
      'El login con contraseña incorrecta no responde UNAUTHENTICATED.'
    );
  });

  test('el login NO acepta el bypass con payload SQL', async () => {
    const http = agente();
    const res = await graphqlLogin(http, "' OR 1=1 --", 'cualquiera');

    assert.equal(
      codigoDeError(res),
      'UNAUTHENTICATED',
      'El login aceptó el payload SQL: la inyección sigue abierta.'
    );

    const yo = await http
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ query: 'query Yo { yo { id usuario rol } }' }));
    assert.equal(yo.body?.data?.yo, null, 'Quedó una sesión abierta tras un login inyectado.');
  });

  test('el login NO acepta el payload que comenta la contraseña', async () => {
    const res = await graphqlLogin(agente(), "admin'--", 'cualquiera');
    assert.equal(
      codigoDeError(res),
      'UNAUTHENTICATED',
      'El login aceptó "admin\'--" sin contraseña válida.'
    );
  });
});
