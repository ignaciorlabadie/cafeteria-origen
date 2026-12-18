import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { describe, expect, test } from 'vitest';

/**
 * Spec 019 · `public/js/graphql.js` (CA-1 a CA-6).
 *
 * El archivo es JS plano para el navegador: se ejecuta con `node:vm` en un
 * contexto con `window`, `document.cookie` y un `fetch` falso que registra
 * cada llamada. No hace falta un entorno DOM ni dependencias nuevas.
 */

const RUTA_CLIENTE = path.join(__dirname, '..', '..', 'src', 'public', 'js', 'graphql.js');

type Variables = Record<string, unknown>;
type Consultar = (operacion: string, variables?: Variables) => Promise<unknown>;

interface Llamada {
  url: string;
  init: RequestInit;
}

/** Qué devuelve el `fetch` falso: una respuesta HTTP o un fallo de red. */
type RespuestaFalsa = { status: number; cuerpo: string } | 'red';

interface ClienteDePrueba {
  consultar: Consultar;
  llamadas: Llamada[];
}

function cargarCliente(respuesta: RespuestaFalsa, cookie = ''): ClienteDePrueba {
  const llamadas: Llamada[] = [];

  const fetchFalso = (url: string, init: RequestInit): Promise<Response> => {
    llamadas.push({ url, init });
    if (respuesta === 'red') return Promise.reject(new TypeError('Failed to fetch'));
    return Promise.resolve(
      new Response(respuesta.cuerpo, {
        status: respuesta.status,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  };

  const ventana: { consultar?: Consultar; fetch: typeof fetchFalso } = { fetch: fetchFalso };
  const contexto = vm.createContext({ window: ventana, document: { cookie }, fetch: fetchFalso });
  vm.runInContext(readFileSync(RUTA_CLIENTE, 'utf8'), contexto);

  const consultar = ventana.consultar;
  if (typeof consultar !== 'function') throw new Error('graphql.js no expone window.consultar');
  return { consultar, llamadas };
}

function respuestaJson(status: number, cuerpo: unknown): RespuestaFalsa {
  return { status, cuerpo: JSON.stringify(cuerpo) };
}

const YO = 'query Yo { yo { id } }';
const SOLO_DATA = respuestaJson(200, { data: { yo: null } });

function cabecera(llamada: Llamada | undefined, nombre: string): string | null {
  return new Headers(llamada?.init.headers).get(nombre);
}

describe('Spec 019 · cliente GraphQL del front (unitario)', () => {
  test('CA-1: hace un POST a /graphql con JSON, credentials y { query, variables }', async () => {
    const { consultar, llamadas } = cargarCliente(SOLO_DATA);

    await consultar(YO, { a: 1 });

    expect(llamadas).toHaveLength(1);
    const [llamada] = llamadas;
    expect(llamada?.url).toBe('/graphql');
    expect(llamada?.init.method).toBe('POST');
    expect(llamada?.init.credentials).toBe('same-origin');
    expect(cabecera(llamada, 'Content-Type')).toBe('application/json');
    expect(JSON.parse(String(llamada?.init.body))).toEqual({ query: YO, variables: { a: 1 } });
  });

  test('CA-1: sin variables manda variables: {}', async () => {
    const { consultar, llamadas } = cargarCliente(SOLO_DATA);

    await consultar(YO);

    expect(JSON.parse(String(llamadas[0]?.init.body))).toEqual({ query: YO, variables: {} });
  });

  test('CA-2: con la cookie csrf manda X-CSRF-Token con su valor', async () => {
    const { consultar, llamadas } = cargarCliente(SOLO_DATA, 'otra=1; csrf=abc');

    await consultar(YO);

    expect(cabecera(llamadas[0], 'X-CSRF-Token')).toBe('abc');
  });

  test('CA-2: sin la cookie csrf no manda X-CSRF-Token', async () => {
    const { consultar, llamadas } = cargarCliente(SOLO_DATA, 'otra=1');

    await consultar(YO);

    expect(cabecera(llamadas[0], 'X-CSRF-Token')).toBeNull();
  });

  test('CA-3: con { data } resuelve con data', async () => {
    const { consultar } = cargarCliente(SOLO_DATA);

    await expect(consultar(YO)).resolves.toEqual({ yo: null });
  });

  test('CA-4: con errors y HTTP 200 rechaza con message y code, aunque venga data', async () => {
    const { consultar } = cargarCliente(
      respuestaJson(200, {
        data: null,
        errors: [
          {
            message: 'La cantidad debe estar entre 1 y 20',
            path: ['crearPedido'],
            extensions: { code: 'BAD_USER_INPUT' },
          },
        ],
      })
    );

    await expect(consultar(YO)).rejects.toMatchObject({
      message: 'La cantidad debe estar entre 1 y 20',
      code: 'BAD_USER_INPUT',
    });
  });

  test('CA-5: un 403 { error } fuera del formato GraphQL rechaza con ese texto y FORBIDDEN', async () => {
    const { consultar } = cargarCliente(
      respuestaJson(403, { error: 'Token anti-CSRF inválido o ausente.' })
    );

    await expect(consultar(YO)).rejects.toMatchObject({
      message: 'Token anti-CSRF inválido o ausente.',
      code: 'FORBIDDEN',
    });
  });

  test('CA-5: si falla la red rechaza con «Error de conexión con el servidor.»', async () => {
    const { consultar } = cargarCliente('red');

    await expect(consultar(YO)).rejects.toMatchObject({
      message: 'Error de conexión con el servidor.',
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  test('CA-5: si el cuerpo no es JSON rechaza con «Error de conexión con el servidor.»', async () => {
    const { consultar } = cargarCliente({ status: 502, cuerpo: '<html>Bad Gateway</html>' });

    await expect(consultar(YO)).rejects.toMatchObject({
      message: 'Error de conexión con el servidor.',
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  test.each(['{ yo { id } }', 'query { yo { id } }', 'mutation { logout }'])(
    'CA-6: la operación sin nombre «%s» se rechaza sin hacer fetch',
    async (operacion) => {
      const { consultar, llamadas } = cargarCliente(SOLO_DATA);

      await expect(consultar(operacion)).rejects.toMatchObject({
        message: 'La operación debe tener nombre.',
      });
      expect(llamadas).toHaveLength(0);
    }
  );
});
