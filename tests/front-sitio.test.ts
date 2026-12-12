import request from 'supertest';
import { describe, expect, test } from 'vitest';

import { app } from './helpers';

/**
 * Spec 019 · el sitio público habla solo con /graphql (CA-7 a CA-10 y CA-15).
 *
 * Tests estáticos: se piden los archivos al servidor real (express.static) y
 * se revisa su contenido. La interacción (CA-11 a CA-14) la cubre la E2E de
 * la 022.
 */

async function archivo(ruta: string): Promise<{ status: number; texto: string }> {
  const res = await request(app).get(ruta);
  return { status: res.status, texto: res.text };
}

/** Colapsa espacios y saltos de línea para comparar operaciones GraphQL. */
function compacto(texto: string): string {
  return texto.replace(/\s+/g, ' ');
}

const OPERACIONES_DEL_SITIO = [
  'query CatalogoSitio',
  'mutation CrearPedido',
  'query ResenasSitio',
  'mutation CrearResena',
  'query SesionSitio',
  'mutation LoginSitio',
  'mutation LogoutSitio',
];

describe('Spec 019 · sitio público migrado a GraphQL (estático)', () => {
  test('CA-7: GET / carga /js/graphql.js antes que /js/app.js y no tiene <script> inline', async () => {
    const { status, texto } = await archivo('/');

    expect(status).toBe(200);
    const cliente = texto.indexOf('src="/js/graphql.js"');
    const sitio = texto.indexOf('src="/js/app.js"');
    expect(cliente).toBeGreaterThanOrEqual(0);
    expect(sitio).toBeGreaterThan(cliente);
    expect(texto).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i);
  });

  test('CA-8: fetch( aparece en graphql.js y no en app.js', async () => {
    const cliente = await archivo('/js/graphql.js');
    const sitio = await archivo('/js/app.js');

    expect(cliente.status).toBe(200);
    expect(cliente.texto).toContain('fetch(');
    expect(sitio.status).toBe(200);
    expect(sitio.texto).not.toContain('fetch(');
  });

  test('CA-9: app.js usa consultar y define las operaciones del sitio con nombre', async () => {
    const { texto } = await archivo('/js/app.js');

    expect(texto).toContain('consultar(');
    for (const operacion of OPERACIONES_DEL_SITIO) {
      expect(texto).toContain(operacion);
    }
  });

  test('CA-9: app.js no usa innerHTML, /api, ${ ni gramosCafe', async () => {
    const { texto } = await archivo('/js/app.js');

    expect(texto).not.toContain('innerHTML');
    expect(texto).not.toContain('/api');
    expect(texto).not.toContain('${');
    expect(texto).not.toContain('gramosCafe');
  });

  test('CA-9: CatalogoSitio pide exactamente id nombre tipo tamanio precio variedad { nombre }', async () => {
    const { texto } = await archivo('/js/app.js');

    expect(compacto(texto)).toContain(
      'productos(filtro: $filtro) { id nombre tipo tamanio precio variedad { nombre } }'
    );
  });

  test('CA-10: los filtros de tipo usan los valores del enum TipoProducto', async () => {
    const { texto } = await archivo('/');

    expect(texto).toContain('data-tipo="EXPRESO"');
    expect(texto).toContain('data-tipo="FILTRADO"');
    expect(texto).toContain('data-tipo="PASTELERIA"');
  });

  test('CA-10: la mesa es numérica y el pedido no pide el nombre del cliente', async () => {
    const { texto } = await archivo('/');

    const mesa = texto.match(/<input[^>]*id="pedido-mesa"[^>]*>/);
    expect(mesa?.[0]).toContain('type="number"');
    expect(texto).not.toContain('pedido-cliente');
  });

  test('CA-10: las reseñas tienen login con #login-feedback y no piden autor', async () => {
    const { texto } = await archivo('/');

    expect(texto).toContain('id="form-login"');
    expect(texto).toContain('id="login-feedback"');
    expect(texto).not.toContain('resena-autor');
  });

  test('CA-15: el carrito no muestra un total calculado en el front', async () => {
    const pagina = await archivo('/');
    const sitio = await archivo('/js/app.js');

    expect(pagina.texto).not.toContain('resumen-total');
    expect(sitio.texto).not.toContain('resumen-total');
    expect(sitio.texto).not.toMatch(/precio\s*\*|\*\s*[\w.]*precio/);
  });
});
