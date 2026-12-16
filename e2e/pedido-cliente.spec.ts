/**
 * Spec 022 · Historia 2: un cliente arma y envía un pedido (CA-4 a CA-6).
 * También cubre 019 CA-12 (carrito vacío después de enviar).
 *
 * Interacciona como un usuario real: clics en el sitio, formularios.
 * Las únicas llamadas directas a la API son para capturar operaciones
 * (CA-5, CA-6) y para preparar la base antes de cada test.
 */

import { test, expect } from '@playwright/test';
import { prepararBase, capturarOperaciones, tokenCsrf } from './helpers';
import type { APIRequestContext } from '@playwright/test';

const CREAR_PEDIDO =
  'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total mesa { numero } } }';

const CATALOGO =
  'query CatalogoSitio($filtro: FiltroProductos) { productos(filtro: $filtro) { id nombre tipo tamanio gramosCafe precio variedad { nombre } } }';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ request }) => {
  await prepararBase(request);
});

test('CA-4: cliente envía pedido en mesa 4 → feedback con total y carrito vacío', async ({
  page,
}) => {
  await page.goto('/');

  // Espera a que cargue el catálogo (ya no muestra "Cargando el catálogo…")
  await page.locator('#productos-grid').waitFor({ state: 'visible' });

  // Agrega 2× «Espresso Mediano Colombia» (producto 5) y 1× «Muffin de chocolate» (producto 19)
  const expresoMediano = page
    .locator('.product-card')
    .filter({ hasText: 'Espresso Mediano Colombia' });
  await expresoMediano.getByRole('button', { name: 'Agregar' }).click();
  await expresoMediano.getByRole('button', { name: 'Agregar' }).click();

  const muffin = page.locator('.product-card').filter({ hasText: 'Muffin de chocolate' });
  await muffin.getByRole('button', { name: 'Agregar' }).click();

  // Escribe la mesa 4 y envía
  await page.fill('#pedido-mesa', '4');
  await page.click('#form-pedido button[type="submit"]');

  // Feedback con el total ($ 17.220,00 = 2 × 7360 + 2500) y la mesa.
  // es-AR separa «$» del número con U+00A0: \s lo acepta.
  const feedback = page.locator('#pedido-feedback');
  await expect(feedback).toHaveText(
    /¡Pedido #\d+ recibido! Total \$\s17\.220,00\. Te atendemos en la mesa 4\./
  );

  // El carrito queda vacío
  await expect(page.locator('#carrito .empty')).toHaveText('El carrito está vacío.');
});

test('CA-5: exactamente un POST /graphql con CrearPedido, valores en variables', async ({
  page,
  request,
}) => {
  const operaciones = capturarOperaciones(page);

  await page.goto('/');

  const expresoMediano = page
    .locator('.product-card')
    .filter({ hasText: 'Espresso Mediano Colombia' });
  await expresoMediano.getByRole('button', { name: 'Agregar' }).click();
  await expresoMediano.getByRole('button', { name: 'Agregar' }).click();

  const muffin = page.locator('.product-card').filter({ hasText: 'Muffin de chocolate' });
  await muffin.getByRole('button', { name: 'Agregar' }).click();

  await page.fill('#pedido-mesa', '4');
  await page.click('#form-pedido button[type="submit"]');

  // Espera a que llegue el feedback antes de inspeccionar las operaciones
  await page.locator('#pedido-feedback').waitFor({ state: 'visible' });

  const crears = operaciones.filter((o) => o.operationName === 'CrearPedido');
  expect(crears).toHaveLength(1);

  const variables = crears[0]?.variables as {
    input?: { mesaId?: number; items?: Array<{ productoId: string; cantidad: number }> };
  } | undefined;
  const input = variables?.input;
  expect(input?.mesaId).toBe(4);
  expect(input?.items).toHaveLength(2);
  expect(input?.items?.[0]).toEqual({ productoId: '5', cantidad: 2 });
  expect(input?.items?.[1]).toEqual({ productoId: '19', cantidad: 1 });

  // El texto de la operación no contiene los valores del usuario
  const textoOp = crears[0]?.query ?? '';
  expect(textoOp).not.toContain('4');
  expect(textoOp).not.toContain('5');
  expect(textoOp).not.toContain('19');
});

test('CA-6: el catálogo llega en un POST /graphql (CatalogoSitio) sin gramosCafe', async ({
  page,
}) => {
  const operaciones = capturarOperaciones(page);

  await page.goto('/');

  // Espera a que carguen los productos
  await page.locator('#productos-grid .product-card').first().waitFor();

  const catalogs = operaciones.filter((o) => o.operationName === 'CatalogoSitio');
  expect(catalogs.length).toBeGreaterThan(0);

  const textoOp = catalogs[0]?.query ?? '';
  expect(textoOp).toContain('CatalogoSitio');
  expect(textoOp).not.toContain('gramosCafe');
});

test('019 CA-12: carrito vacío después de enviar; sin carrito no se envía CrearPedido', async ({
  page,
  request,
}) => {
  // Se escucha desde antes de cargar la página: así se ve si se envió algo.
  const operaciones = capturarOperaciones(page);

  // Con carrito vacío, al intentar enviar se muestra «Agregá al menos un producto.»
  await page.goto('/');
  await page.fill('#pedido-mesa', '4');
  await page.click('#form-pedido button[type="submit"]');

  const feedback = page.locator('#pedido-feedback');
  await expect(feedback).toHaveText('Agregá al menos un producto.');

  // No se envió CrearPedido
  const crears = operaciones.filter((o) => o.operationName === 'CrearPedido');
  expect(crears).toHaveLength(0);
});

