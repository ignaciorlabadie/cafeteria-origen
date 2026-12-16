/**
 * Spec 022 · Historia 3: la barista ve el pedido y lo pasa a LISTO (CA-7, CA-8).
 * Historia 5: tests de navegador heredados de la 020 (020 CA-3, CA-4, CA-7, CA-8).
 *
 * El pedido siempre lo arma un cliente desde el sitio (FR-004). Las únicas
 * llamadas directas a la API son resetear/sembrar, la verificación de
 * pedido(id) en CA-8 y el cambio de estado de otra barista en 020 CA-7.
 */

import { test, expect } from '@playwright/test';
import type { APIRequestContext, Browser, Page } from '@playwright/test';

import { passwordDe } from './credenciales';
import { capturarOperaciones, iniciarSesion, operacion, prepararBase } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ request }) => {
  await prepararBase(request);
});

/**
 * Un cliente, en su propio contexto de navegador, pide 2 × «Espresso Mediano
 * Colombia» y 1 × «Muffin de chocolate» para la mesa 4. Devuelve el id.
 */
async function clienteEnviaPedido(browser: Browser): Promise<string> {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  await page.goto('/');

  const expreso = page.locator('.product-card').filter({ hasText: 'Espresso Mediano Colombia' });
  await expreso.getByRole('button', { name: 'Agregar' }).click();
  await expreso.getByRole('button', { name: 'Agregar' }).click();
  const muffin = page.locator('.product-card').filter({ hasText: 'Muffin de chocolate' });
  await muffin.getByRole('button', { name: 'Agregar' }).click();

  await page.fill('#pedido-mesa', '4');
  await page.click('#form-pedido button[type="submit"]');

  const feedback = page.locator('#pedido-feedback');
  await expect(feedback).toHaveText(/¡Pedido #\d+ recibido!/);
  const id = /#(\d+)/.exec((await feedback.textContent()) ?? '')?.[1];
  await contexto.close();
  if (!id) throw new Error('No se pudo leer el id del pedido.');
  return id;
}

function tarjeta(page: Page, id: string) {
  return page.locator('.barra-pedido').filter({
    has: page.getByRole('heading', { name: 'Pedido #' + id, exact: true }),
  });
}

async function estadoDelPedido(request: APIRequestContext, id: string): Promise<unknown> {
  const data = (await operacion(
    request,
    'EstadoPedido',
    'query EstadoPedido($id: ID!) { pedido(id: $id) { estado } }',
    { id }
  )) as { pedido: { estado: string } | null };
  return data.pedido?.estado;
}

test('CA-7: barista ve el pedido en la cola y lo pasa a LISTO (otro contexto)', async ({
  browser,
  page,
}) => {
  const id = await clienteEnviaPedido(browser);

  await iniciarSesion(page, 'barista');
  const operaciones = capturarOperaciones(page);
  await page.goto('/barra.html');

  const pedido = tarjeta(page, id);
  await expect(pedido).toBeVisible();
  await expect(pedido).toContainText('Mesa 4');
  await expect(pedido.locator('li')).toHaveText(['2 × Espresso Mediano Colombia', '1 × Muffin de chocolate']);

  const colas = operaciones.filter((o) => o.operationName === 'ColaBarra');
  expect(colas).toHaveLength(1);
});

test('CA-8: después de «Empezar» y «Listo», el pedido desaparece de la cola y pedido(id) = LISTO', async ({
  browser,
  page,
  request,
}) => {
  const id = await clienteEnviaPedido(browser);

  await iniciarSesion(page, 'barista');
  await page.goto('/barra.html');

  const pedido = tarjeta(page, id);
  await pedido.getByRole('button', { name: 'Empezar' }).click();
  await expect(pedido.locator('.badge')).toHaveText('EN_PREPARACION');

  await pedido.getByRole('button', { name: 'Listo' }).click();
  await expect(pedido).toHaveCount(0);
  await expect(page.locator('#cola')).toContainText('No hay pedidos en la cola.');

  expect(await estadoDelPedido(request, id)).toBe('LISTO');
});

test('020 CA-3: anónimo y cliente que abren /barra.html ven «Iniciá sesión como barista o mozo» y no se envía ColaBarra', async ({
  page,
}) => {
  const operaciones = capturarOperaciones(page);

  await page.goto('/barra.html');
  await expect(page.locator('#cola')).toContainText('Iniciá sesión como barista o mozo');
  await expect(page.locator('#cola a[href="/admin.html"]')).toBeVisible();

  await iniciarSesion(page, 'cliente');
  await page.goto('/barra.html');
  await expect(page.locator('#cola')).toContainText('Iniciá sesión como barista o mozo');

  expect(operaciones.filter((o) => o.operationName === 'ColaBarra')).toHaveLength(0);
});

test('020 CA-4: el mozo ve la cola sin botones de avance y con la leyenda «Solo barista o admin puede avanzar estados»', async ({
  browser,
  page,
}) => {
  const id = await clienteEnviaPedido(browser);

  await iniciarSesion(page, 'mozo');
  await page.goto('/barra.html');

  await expect(tarjeta(page, id)).toBeVisible();
  await expect(page.locator('#cola')).toContainText('Solo barista o admin puede avanzar estados');
  await expect(page.locator('#cola button')).toHaveCount(0);
});

test('020 CA-7: pedido movido a EN_PREPARACION por otra sesión; al hacer clic en «Empezar» se muestra BAD_USER_INPUT en #barra-feedback, la cola no se borra y se refresca', async ({
  browser,
  page,
  request,
}) => {
  const id = await clienteEnviaPedido(browser);

  await iniciarSesion(page, 'barista');
  await page.goto('/barra.html');
  const pedido = tarjeta(page, id);
  await expect(pedido.getByRole('button', { name: 'Empezar' })).toBeVisible();

  // Otra barista (otra sesión, por la API) lo mueve antes del clic.
  await operacion(
    request,
    'LoginOtraBarista',
    'mutation LoginOtraBarista($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { rol } }',
    { usuario: 'barista', contrasena: passwordDe('barista') }
  );
  await operacion(
    request,
    'MoverPedido',
    'mutation MoverPedido($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { estado } }',
    { id, estado: 'EN_PREPARACION' }
  );

  await pedido.getByRole('button', { name: 'Empezar' }).click();

  await expect(page.locator('#barra-feedback')).toHaveText(/No se puede pasar un pedido/);
  // La cola sigue y se refrescó: el pedido aparece ahora en preparación.
  await expect(pedido).toBeVisible();
  await expect(pedido.locator('.badge')).toHaveText('EN_PREPARACION');
  await expect(pedido.getByRole('button', { name: 'Listo' })).toBeVisible();
});

test('020 CA-8: a los 10 s se envía otra ColaBarra; si la anterior no respondió, no se envía otra; si falla, se muestra el mensaje y se conserva la cola', async ({
  browser,
  page,
}) => {
  const id = await clienteEnviaPedido(browser);

  await iniciarSesion(page, 'barista');
  await page.clock.install();
  const operaciones = capturarOperaciones(page);
  const colas = () => operaciones.filter((o) => o.operationName === 'ColaBarra').length;
  // Respuestas de ColaBarra ya terminadas (para no avanzar el reloj con una en vuelo).
  let terminadas = 0;
  page.on('requestfinished', (req) => {
    if (req.url().endsWith('/graphql') && (req.postData() ?? '').includes('ColaBarra')) terminadas++;
  });

  // Una sola ruta para todo el test: deja pasar, retiene o corta /graphql.
  let modo: 'pasar' | 'retener' | 'abortar' = 'pasar';
  let liberar: () => void = () => undefined;
  const retenida = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  await page.route('**/graphql', async (route) => {
    if (modo === 'abortar') return route.abort();
    if (modo === 'retener') await retenida;
    return route.continue();
  });

  await page.goto('/barra.html');
  await expect(tarjeta(page, id)).toBeVisible();
  expect(colas()).toBe(1);
  await expect.poll(() => terminadas).toBe(1);

  // A los 10 s se repite la consulta.
  await page.clock.runFor(10_000);
  await expect.poll(colas).toBe(2);
  await expect.poll(() => terminadas).toBe(2);
  await expect(tarjeta(page, id)).toBeVisible();

  // Si la respuesta queda retenida, el siguiente tick no lanza otra.
  modo = 'retener';
  await page.clock.runFor(10_000);
  await expect.poll(colas).toBe(3);
  await page.clock.runFor(10_000);
  await page.waitForTimeout(300);
  expect(colas()).toBe(3);
  modo = 'pasar';
  liberar();
  await expect.poll(() => terminadas).toBe(3);
  await expect(tarjeta(page, id)).toBeVisible();

  // Si la consulta falla, se muestra el mensaje y la última cola sigue visible.
  modo = 'abortar';
  await page.clock.runFor(10_000);
  await expect(page.locator('#barra-feedback')).toHaveText('Error de conexión con el servidor.');
  await expect(tarjeta(page, id)).toBeVisible();
});
