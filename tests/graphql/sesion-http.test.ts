import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import request from 'supertest';

import { agente, app, borrarUsuarioDePrueba, crearUsuarioDePrueba, prepararBase, tokenCsrf, type Agente } from '../helpers';

/**
 * Spec 008 · sesión por GraphQL de punta a punta: cookies `sid` y `csrf`,
 * regeneración del id y token anti-CSRF del TP4 en `logout`.
 */

const LOGIN = 'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id usuario rol } }';
const LOGOUT = 'mutation Salir { logout }';
const YO = 'query Yo { yo { id usuario rol } }';

const BARISTA = { usuario: 'gql_ses_http_barista', contrasena: 'Barista-008-http' };

/** POST /graphql con JSON y, si se pasa, el token anti-CSRF. */
function graphql(cliente: Agente, query: string, variables: Record<string, unknown> = {}, token?: string | null) {
  const peticion = cliente.post('/graphql').set('Content-Type', 'application/json');
  if (token) peticion.set('X-CSRF-Token', token);
  return peticion.send(JSON.stringify({ query, variables }));
}

function iniciarSesion(cliente: Agente, token?: string | null) {
  return graphql(cliente, LOGIN, { u: BARISTA.usuario, c: BARISTA.contrasena }, token);
}

/** Línea `Set-Cookie` de la cookie indicada, o `''` si no está. */
function setCookie(res: request.Response, nombre: string): string {
  const cabeceras = (res.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
  return cabeceras.find((linea) => linea.startsWith(`${nombre}=`)) ?? '';
}

/** Valor de la cookie indicada en la respuesta. */
function valorCookie(res: request.Response, nombre: string): string {
  return setCookie(res, nombre).split(';')[0].slice(nombre.length + 1);
}

/** `yo` usando solo la cookie `sid` indicada, sin el agente que la recibió. */
function yoConSid(sid: string) {
  return request(app)
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .set('Cookie', `sid=${sid}`)
    .send(JSON.stringify({ query: YO }));
}

describe('Spec 008 · sesión por GraphQL (HTTP)', () => {
  beforeAll(async () => {
    await prepararBase();
    const { res } = await crearUsuarioDePrueba(BARISTA.usuario, BARISTA.contrasena, 'barista');
    expect(res.status).toBe(200);
  });

  afterAll(async () => {
    await borrarUsuarioDePrueba(BARISTA.usuario);
  });

  test('CA-1: login correcto devuelve el barista y setea sid (HttpOnly, SameSite=Lax) y csrf', async () => {
    const res = await iniciarSesion(agente());

    expect(res.status).toBe(200);
    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.login).toMatchObject({ usuario: BARISTA.usuario, rol: 'BARISTA' });
    expect(typeof res.body.data.login.id).toBe('string');

    const sid = setCookie(res, 'sid');
    expect(sid).toMatch(/^sid=[0-9a-f]{64};/);
    expect(sid).toMatch(/HttpOnly/i);
    expect(sid).toMatch(/SameSite=Lax/i);
    expect(setCookie(res, 'csrf')).toMatch(/^csrf=[0-9a-f]{64};/);
  });

  test('CA-2: con la cookie recibida y el token anti-CSRF, yo devuelve el mismo usuario', async () => {
    const cliente = agente();
    const login = await iniciarSesion(cliente);
    const token = await tokenCsrf(cliente);

    const res = await graphql(cliente, YO, {}, token);

    expect(res.status).toBe(200);
    expect(res.body.data.yo).toEqual(login.body.data.login);
  });

  test('CA-3: un segundo login emite otro sid y el anterior deja de servir', async () => {
    const cliente = agente();
    const primero = await iniciarSesion(cliente);
    const sidViejo = valorCookie(primero, 'sid');

    const segundo = await iniciarSesion(cliente, await tokenCsrf(cliente));
    const sidNuevo = valorCookie(segundo, 'sid');

    expect(segundo.status).toBe(200);
    expect(sidNuevo).toMatch(/^[0-9a-f]{64}$/);
    expect(sidNuevo).not.toBe(sidViejo);

    const conViejo = await yoConSid(sidViejo);
    expect(conViejo.status).toBe(200);
    expect(conViejo.body.data.yo).toBeNull();
  });

  test('CA-13: logout con token devuelve true, borra las cookies y la vieja ya no sirve', async () => {
    const cliente = agente();
    const login = await iniciarSesion(cliente);
    const sid = valorCookie(login, 'sid');

    const res = await graphql(cliente, LOGOUT, {}, await tokenCsrf(cliente));

    expect(res.status).toBe(200);
    expect(res.body.data.logout).toBe(true);
    expect(setCookie(res, 'sid')).toMatch(/^sid=;/);
    expect(setCookie(res, 'csrf')).toMatch(/^csrf=;/);

    const conVieja = await yoConSid(sid);
    expect(conVieja.body.data.yo).toBeNull();
  });

  test('CA-15: logout con sesión y sin token anti-CSRF responde 403 y la sesión sigue activa', async () => {
    const cliente = agente();
    await iniciarSesion(cliente);

    const res = await graphql(cliente, LOGOUT);

    expect(res.status).toBe(403);
    expect(res.body.data).toBeUndefined();

    const yo = await graphql(cliente, YO, {}, await tokenCsrf(cliente));
    expect(yo.body.data.yo).toMatchObject({ usuario: BARISTA.usuario });
  });
});
