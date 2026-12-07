import http from 'http';
import type { AddressInfo } from 'net';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import request from 'supertest';

import { agente, app, borrarUsuarioDePrueba, crearUsuarioDePrueba, login, prepararBase } from '../helpers';

/**
 * Spec 018 · Falla 32: cuerpo máximo de 100 KB en /graphql, con respuesta
 * 413 en formato GraphQL. El resto de la app conserva sus límites.
 */

const RESPUESTA_413 = {
  errors: [
    {
      message: 'La petición supera el tamaño máximo permitido (100 KB).',
      extensions: { code: 'BAD_REQUEST' },
    },
  ],
};

const BARISTA = { usuario: 'gql_barista_018', contrasena: 'Barista-018-segura' };

/** Cuerpo JSON de aproximadamente `kb` kilobytes: una operación válida y una variable de relleno. */
function cuerpoDe(kb: number): string {
  return JSON.stringify({ query: 'query Yo { yo { id } }', variables: { relleno: 'a'.repeat(kb * 1024) } });
}

function enviar(cuerpo: string) {
  return request(app).post('/graphql').set('Content-Type', 'application/json').send(cuerpo);
}

/** Envía el cuerpo en partes, sin Content-Length (Transfer-Encoding: chunked). */
async function enviarPorPartes(cuerpo: string): Promise<{ status: number; body: unknown }> {
  const servidor = app.listen(0);
  await new Promise<void>((resolver) => servidor.once('listening', () => resolver()));
  const { port } = servidor.address() as AddressInfo;

  try {
    return await new Promise((resolver, rechazar) => {
      const peticion = http.request(
        {
          port,
          method: 'POST',
          path: '/graphql',
          headers: { 'Content-Type': 'application/json', 'Transfer-Encoding': 'chunked' },
        },
        (respuesta) => {
          let texto = '';
          respuesta.setEncoding('utf8');
          respuesta.on('data', (parte: string) => (texto += parte));
          respuesta.on('end', () => resolver({ status: respuesta.statusCode ?? 0, body: JSON.parse(texto) }));
        }
      );
      // El servidor puede cortar antes de recibir todo: no es un fallo del test.
      peticion.on('error', (error: NodeJS.ErrnoException) => {
        if (error.code !== 'EPIPE' && error.code !== 'ECONNRESET') rechazar(error);
      });
      const TAMANO_PARTE = 16 * 1024;
      for (let inicio = 0; inicio < cuerpo.length; inicio += TAMANO_PARTE) {
        peticion.write(cuerpo.slice(inicio, inicio + TAMANO_PARTE));
      }
      peticion.end();
    });
  } finally {
    servidor.close();
  }
}

describe('Spec 018 · cuerpos demasiado grandes en /graphql', () => {
  beforeAll(async () => {
    await prepararBase();
    const { res } = await crearUsuarioDePrueba(BARISTA.usuario, BARISTA.contrasena, 'barista');
    expect(res.status).toBe(200);
  });

  afterAll(async () => {
    await borrarUsuarioDePrueba(BARISTA.usuario);
  });

  test('CA-1: un cuerpo de 150 KB responde 413 con el error en formato GraphQL y no se ejecuta', async () => {
    const res = await enviar(cuerpoDe(150));

    expect(res.status).toBe(413);
    expect(res.body).toEqual(RESPUESTA_413);
  });

  test('CA-2: un cuerpo de 2 MB responde lo mismo', async () => {
    const res = await enviar(cuerpoDe(2048));

    expect(res.status).toBe(413);
    expect(res.body).toEqual(RESPUESTA_413);
  });

  test('CA-3: un cuerpo grande enviado por partes, sin Content-Length, también se corta', async () => {
    const res = await enviarPorPartes(cuerpoDe(150));

    expect(res.status).toBe(413);
    expect(res.body).toEqual(RESPUESTA_413);
  });

  test('CA-4: con sesión y sin token anti-CSRF, un cuerpo grande responde 413 o 403, nunca 200', async () => {
    const a = agente();
    expect((await login(a, BARISTA.usuario, BARISTA.contrasena)).status).toBe(200);

    const res = await a.post('/graphql').set('Content-Type', 'application/json').send(cuerpoDe(150));

    expect([403, 413]).toContain(res.status);
    expect(res.body?.data).toBeUndefined();
  });
});

describe('Spec 018 · las peticiones normales no cambian', () => {
  test('CA-5: un cuerpo de 90 KB se ejecuta normalmente', async () => {
    const res = await enviar(cuerpoDe(90));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { yo: null } });
  });

  test('CA-6: las rutas REST conservan el límite de 1 MB (un cuerpo de 150 KB no da 413)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ username: 'x', password: 'a'.repeat(150 * 1024) }));

    expect(res.status).not.toBe(413);
  });
});
