import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { describe, expect, test } from 'vitest';

/**
 * Spec 021 · `window.subirImagen` en `public/js/graphql.js` (CA-14).
 *
 * Igual que el test de la 019: el archivo se ejecuta con `node:vm` y un
 * `fetch` falso que registra cada llamada.
 */

const RUTA_CLIENTE = path.join(__dirname, '..', '..', 'src', 'public', 'js', 'graphql.js');

type SubirImagen = (nombre: string, contenidoBase64: string) => Promise<{ url: string }>;

interface Llamada {
  url: string;
  init: RequestInit;
}

type RespuestaFalsa = { status: number; cuerpo: unknown } | 'red';

interface ErrorConCodigo {
  message: string;
  code: string;
}

function cargarCliente(
  respuesta: RespuestaFalsa,
  cookie = ''
): { subirImagen: SubirImagen; llamadas: Llamada[] } {
  const llamadas: Llamada[] = [];

  const fetchFalso = (url: string, init: RequestInit): Promise<Response> => {
    llamadas.push({ url, init });
    if (respuesta === 'red') return Promise.reject(new TypeError('Failed to fetch'));
    return Promise.resolve(
      new Response(JSON.stringify(respuesta.cuerpo), {
        status: respuesta.status,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  };

  const ventana: { subirImagen?: SubirImagen; fetch: typeof fetchFalso } = { fetch: fetchFalso };
  const contexto = vm.createContext({ window: ventana, document: { cookie }, fetch: fetchFalso });
  vm.runInContext(readFileSync(RUTA_CLIENTE, 'utf8'), contexto);

  const subirImagen = ventana.subirImagen;
  if (typeof subirImagen !== 'function') throw new Error('graphql.js no expone window.subirImagen');
  return { subirImagen, llamadas };
}

async function rechazo(promesa: Promise<unknown>): Promise<ErrorConCodigo> {
  try {
    await promesa;
  } catch (error) {
    const { message, code } = error as ErrorConCodigo;
    return { message, code };
  }
  throw new Error('La promesa debía rechazar');
}

const SUBIDA_OK = { status: 200, cuerpo: { mensaje: 'Archivo subido.', url: '/uploads/abc.png', bytes: 8 } };

describe('Spec 021 · subirImagen (unitario)', () => {
  test('CA-14: hace un POST JSON a /api/admin/imagenes con credentials y { nombre, contenidoBase64 }', async () => {
    const { subirImagen, llamadas } = cargarCliente(SUBIDA_OK);

    await subirImagen('logo.png', 'iVBORw0KGgo=');

    expect(llamadas).toHaveLength(1);
    const [llamada] = llamadas;
    expect(llamada?.url).toBe('/api/admin/imagenes');
    expect(llamada?.init.method).toBe('POST');
    expect(llamada?.init.credentials).toBe('same-origin');
    expect(new Headers(llamada?.init.headers).get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(llamada?.init.body))).toEqual({
      nombre: 'logo.png',
      contenidoBase64: 'iVBORw0KGgo=',
    });
  });

  test('CA-14: reenvía la cookie csrf en X-CSRF-Token', async () => {
    const { subirImagen, llamadas } = cargarCliente(SUBIDA_OK, 'otra=1; csrf=abc');

    await subirImagen('logo.png', 'AAAA');

    expect(new Headers(llamadas[0]?.init.headers).get('X-CSRF-Token')).toBe('abc');
  });

  test('CA-14: resuelve con la url de la imagen', async () => {
    const { subirImagen } = cargarCliente(SUBIDA_OK);

    await expect(subirImagen('logo.png', 'AAAA')).resolves.toMatchObject({ url: '/uploads/abc.png' });
  });

  test('CA-14: un 400 { error } rechaza con ese mensaje y BAD_USER_INPUT', async () => {
    const { subirImagen } = cargarCliente({ status: 400, cuerpo: { error: 'Extensión no permitida.' } });

    expect(await rechazo(subirImagen('nota.txt', 'AAAA'))).toEqual({
      message: 'Extensión no permitida.',
      code: 'BAD_USER_INPUT',
    });
  });

  test('CA-14: 401 y 403 se traducen a UNAUTHENTICATED y FORBIDDEN', async () => {
    const sinSesion = cargarCliente({ status: 401, cuerpo: { error: 'Tenés que iniciar sesión.' } });
    const sinRol = cargarCliente({ status: 403, cuerpo: { error: 'No tenés permiso.' } });

    expect((await rechazo(sinSesion.subirImagen('a.png', 'AAAA'))).code).toBe('UNAUTHENTICATED');
    expect((await rechazo(sinRol.subirImagen('a.png', 'AAAA'))).code).toBe('FORBIDDEN');
  });

  test('CA-14: si falla la red rechaza con «Error de conexión con el servidor.»', async () => {
    const { subirImagen } = cargarCliente('red');

    expect((await rechazo(subirImagen('a.png', 'AAAA'))).message).toBe('Error de conexión con el servidor.');
  });
});
