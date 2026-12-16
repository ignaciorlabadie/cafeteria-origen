import { readFileSync } from 'node:fs';
import path from 'node:path';

import { buildSchema, Kind, parse, validate, visit } from 'graphql';
import request from 'supertest';
import { describe, expect, test } from 'vitest';

import { app } from './helpers';

/**
 * Spec 021 · el panel de administración habla solo con /graphql (CA-1 a CA-3).
 *
 * Tests estáticos: se piden los archivos al servidor real y se revisa su
 * contenido. Las operaciones de admin.js se validan contra el SDL (D6). La
 * interacción (CA-4 a CA-13, CA-15) la cubre e2e/admin.spec.ts.
 */

const SDL = readFileSync(path.join(__dirname, '..', 'src', 'graphql', 'schema.graphql'), 'utf8');
const ESQUEMA = buildSchema(SDL);

const OPERACIONES_DEL_PANEL = [
  'SesionPanel',
  'LoginPanel',
  'LogoutPanel',
  'PanelAdmin',
  'ReportePanel',
  'CambiarEstadoPanel',
  'CambiarRolPanel',
  'ProbarConexionPanel',
];

async function archivo(ruta: string): Promise<{ status: number; texto: string }> {
  const res = await request(app).get(ruta);
  return { status: res.status, texto: res.text };
}

/**
 * Extrae las constantes `var NOMBRE = '…' + '…';` cuyo texto empieza con
 * `query` o `mutation`, uniendo los literales concatenados.
 */
function operacionesDe(js: string): Map<string, string> {
  const operaciones = new Map<string, string>();
  const constante = /var\s+([A-Z][A-Z0-9_]*)\s*=\s*((?:'[^'\n]*'\s*\+?\s*)+);/g;
  for (const [, nombre, cuerpo] of js.matchAll(constante)) {
    const partes = [...(cuerpo ?? '').matchAll(/'([^'\n]*)'/g)].map((p) => p[1] ?? '');
    const texto = partes.join('');
    if (nombre && /^\s*(query|mutation)\b/.test(texto)) operaciones.set(nombre, texto);
  }
  return operaciones;
}

describe('Spec 021 · panel de administración migrado a GraphQL (estático)', () => {
  test('CA-1: GET /admin.html carga /js/graphql.js antes que /js/admin.js y no tiene <script> inline', async () => {
    const { status, texto } = await archivo('/admin.html');

    expect(status).toBe(200);
    const cliente = texto.indexOf('src="/js/graphql.js"');
    const panel = texto.indexOf('src="/js/admin.js"');
    expect(cliente).toBeGreaterThanOrEqual(0);
    expect(panel).toBeGreaterThan(cliente);
    expect(texto).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i);
  });

  test('CA-1: admin.html no tiene los formularios de producto, contraseña ni diagnóstico', async () => {
    const { texto } = await archivo('/admin.html');

    for (const id of ['form-producto', 'form-password', 'btn-diagnostico', 'salida-diagnostico']) {
      expect(texto).not.toContain(`id="${id}"`);
    }
  });

  test('CA-2: admin.js no usa fetch(, innerHTML, /api ni ${', async () => {
    const { status, texto } = await archivo('/js/admin.js');

    expect(status).toBe(200);
    expect(texto).not.toContain('fetch(');
    expect(texto).not.toContain('innerHTML');
    expect(texto).not.toContain('/api');
    expect(texto).not.toContain('${');
  });

  test('CA-2: admin.js usa consultar y define las operaciones del panel con nombre', async () => {
    const { texto } = await archivo('/js/admin.js');

    expect(texto).toContain('consultar(');
    const nombres = [...operacionesDe(texto).values()].map(
      (op) => /^\s*(?:query|mutation)\s+([A-Za-z_][A-Za-z0-9_]*)/.exec(op)?.[1]
    );
    for (const operacion of OPERACIONES_DEL_PANEL) {
      expect(nombres).toContain(operacion);
    }
  });

  test('CA-3: cada operación de admin.js es válida contra el SDL y solo usa variables como argumentos', async () => {
    const { texto } = await archivo('/js/admin.js');
    const operaciones = operacionesDe(texto);
    expect(operaciones.size).toBeGreaterThanOrEqual(OPERACIONES_DEL_PANEL.length);

    for (const [constante, operacion] of operaciones) {
      const documento = parse(operacion);
      const errores = validate(ESQUEMA, documento).map((e) => `${constante}: ${e.message}`);
      expect(errores).toEqual([]);

      const literales: string[] = [];
      visit(documento, {
        OperationDefinition(nodo) {
          if (!nodo.name) literales.push(`${constante}: operación sin nombre`);
        },
        Argument(nodo) {
          if (nodo.value.kind !== Kind.VARIABLE) literales.push(`${constante}: ${nodo.name.value}`);
        },
      });
      expect(literales).toEqual([]);
    }
  });

  test('CA-3: PanelAdmin no pide los ítems de los pedidos ni gramosCafe', async () => {
    const { texto } = await archivo('/js/admin.js');
    const panel = [...operacionesDe(texto).values()].find((op) => /query\s+PanelAdmin\b/.test(op));

    expect(panel).toBeDefined();
    expect(panel).not.toContain('items');
    expect(panel).not.toContain('gramosCafe');
  });
});
