import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import request from 'supertest';

import { app } from './helpers';

const leer = (ruta: string): string =>
  readFileSync(resolve(__dirname, '..', 'src', 'public', ruta), 'utf8');

describe('Spec 020 · Cola de la barra (estático)', () => {
  test('CA-1: GET /barra.html sirve la página con contenedores y scripts en orden', async () => {
    const res = await request(app).get('/barra.html');
    expect(res.status).toBe(200);
    const html = String(res.text);

    const posGraphql = html.indexOf('/js/graphql.js');
    const posBarra = html.indexOf('/js/barra.js');
    expect(posGraphql).toBeGreaterThan(-1);
    expect(posBarra).toBeGreaterThan(posGraphql);
    expect(html).toContain('id="cola"');
    expect(html).toContain('id="barra-feedback"');
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i);
  });

  test('CA-2: barra.js define ColaBarra con los dos alias y los campos mínimos', async () => {
    const res = await request(app).get('/js/barra.js');
    expect(res.status).toBe(200);
    const js = String(res.text);

    expect(js).toContain('ColaBarra');
    expect(js).toMatch(/pendientes\s*:\s*pedidos\s*\(\s*estado\s*:\s*PENDIENTE\s*\)/);
    expect(js).toMatch(/enPreparacion\s*:\s*pedidos\s*\(\s*estado\s*:\s*EN_PREPARACION\s*\)/);
    for (const campo of ['id', 'estado', 'creadoEn', 'mesa { numero }', 'items { cantidad producto { nombre } }']) {
      expect(js.replace(/\s+/g, ' ')).toContain(campo.replace(/\s+/g, ' '));
    }
    expect(js).toContain('cambiarEstadoPedido(id: $id, estado: $estado)');
  });

  test('CA-9: barra.js usa consultar/textContent/setInterval y no fetch ni innerHTML', () => {
    const js = leer('js/barra.js');
    expect(js).toContain('consultar(');
    expect(js).toContain('textContent');
    expect(js).toContain('setInterval');
    expect(js).toMatch(/10\s*000|10000/);
    expect(js).not.toMatch(/\bfetch\s*\(/);
    expect(js).not.toContain('innerHTML');
  });
});