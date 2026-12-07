import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import request from 'supertest';

import {
  agente,
  app,
  borrarUsuarioDePrueba,
  crearUsuarioDePrueba,
  login,
  prepararBase,
  tokenCsrf,
  type Agente,
} from '../helpers';

const CONSULTA_YO = JSON.stringify({ query: 'query Yo { yo { id usuario rol } }' });

const BARISTA = { usuario: 'gql_barista_001', contrasena: 'Barista-001-segura' };

/** Agente con la sesión del barista de prueba iniciada (cookie `sid` y `csrf`). */
async function agenteConSesion(): Promise<Agente> {
  const a = agente();
  const res = await login(a, BARISTA.usuario, BARISTA.contrasena);
  expect(res.status).toBe(200);
  return a;
}

describe('Spec 001 · /graphql por HTTP (integración)', () => {
  beforeAll(async () => {
    await prepararBase();
    const { res } = await crearUsuarioDePrueba(BARISTA.usuario, BARISTA.contrasena, 'barista');
    expect(res.status).toBe(200);
  });

  afterAll(async () => {
    await borrarUsuarioDePrueba(BARISTA.usuario);
  });

  test('CA-1: POST /graphql con JSON y la query Yo responde 200 y { data: { yo: null } }', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send(CONSULTA_YO);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { yo: null } });
  });

  test('CA-3: una mutación por GET se rechaza con 405 y no se ejecuta', async () => {
    const res = await request(app)
      .get('/graphql')
      .query({ query: 'mutation Salir { logout }' })
      .set('apollo-require-preflight', 'true');

    expect(res.status).toBe(405);
    expect(res.body?.data?.logout).toBeUndefined();
  });

  test('CA-6: con sesión de barista y token anti-CSRF, yo devuelve sus datos con rol BARISTA', async () => {
    const a = await agenteConSesion();
    const token = await tokenCsrf(a);

    const res = await a
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('X-CSRF-Token', token ?? '')
      .send(CONSULTA_YO);

    expect(res.status).toBe(200);
    expect(res.body.data.yo).toMatchObject({ usuario: BARISTA.usuario, rol: 'BARISTA' });
    expect(typeof res.body.data.yo.id).toBe('string');
  });

  test('CA-7: con una cookie de sesión inventada, yo devuelve null sin error', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('Cookie', 'sid=' + 'f'.repeat(64))
      .send(CONSULTA_YO);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { yo: null } });
  });

  test('CA-15: un POST con contenido simple (text/plain) se rechaza con 400 y no se ejecuta', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'text/plain')
      .send(CONSULTA_YO);

    expect(res.status).toBe(400);
    expect(res.body?.data).toBeUndefined();
  });

  test('CA-16: con sesión y sin token anti-CSRF, POST /graphql responde 403', async () => {
    const a = await agenteConSesion();

    const res = await a.post('/graphql').set('Content-Type', 'application/json').send(CONSULTA_YO);

    expect(res.status).toBe(403);
    expect(res.body.data).toBeUndefined();
  });

  test('CA-17: con sesión y token anti-CSRF correcto, la operación se ejecuta', async () => {
    const a = await agenteConSesion();
    const token = await tokenCsrf(a);

    const res = await a
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('X-CSRF-Token', token ?? '')
      .send(CONSULTA_YO);

    expect(res.status).toBe(200);
    expect(res.body.errors).toBeUndefined();
  });

  test('CA-18: un POST con Origin de otro sitio se rechaza con 403', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('Origin', 'http://malicioso.example')
      .send(CONSULTA_YO);

    expect(res.status).toBe(403);
  });

  test('CA-23: GET /api/salud sigue respondiendo 200 con ok: true', async () => {
    const res = await request(app).get('/api/salud');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
