/**
 * Spec 021 · panel de administración sobre GraphQL (CA-4 a CA-13 y CA-15).
 *
 * Login por admin.html; los pedidos los arma un cliente desde el sitio, en su
 * propio contexto (igual que barra.spec.ts).
 */

import { test, expect } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

import { passwordDe, type UsuarioE2E } from './credenciales';
import { capturarOperaciones, operacion, prepararBase } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ request }) => {
  await prepararBase(request);
});

/**
 * `resetear`/`sembrar` no restauran los roles de los usuarios: si un test
 * (CA-12) cambia el del mozo, los tests siguientes (barra.spec.ts, 020 CA-4)
 * lo verían como barista. Limpieza por la API, aunque el test falle.
 */
test.afterEach(async ({ request }) => {
  await operacion(
    request,
    'LoginLimpieza',
    'mutation LoginLimpieza($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { rol } }',
    { usuario: 'admin', contrasena: passwordDe('admin') }
  );
  const data = (await operacion(request, 'UsuariosLimpieza', 'query UsuariosLimpieza { usuarios { id usuario rol } }')) as {
    usuarios: Array<{ id: string; usuario: string; rol: string }>;
  };
  const mozo = data.usuarios.find((u) => u.usuario === 'mozo');
  if (mozo && mozo.rol !== 'MOZO') {
    await operacion(
      request,
      'RestaurarMozo',
      'mutation RestaurarMozo($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { rol } }',
      { usuarioId: mozo.id, rol: 'MOZO' }
    );
  }
  await operacion(request, 'LogoutLimpieza', 'mutation LogoutLimpieza { logout }');
});

/** PNG mínimo: alcanza con la firma (magic number) que valida el servidor. */
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

async function entrarAlPanel(page: Page, usuario: UsuarioE2E): Promise<void> {
  await page.goto('/admin.html');
  await page.fill('#login-usuario', usuario);
  await page.fill('#login-password', passwordDe(usuario));
  await page.click('#form-login button[type="submit"]');
  await expect(page.locator('#vista-login')).toBeHidden();
}

async function abrirPestania(page: Page, vista: string): Promise<void> {
  await page.click(`#tabs [data-vista="${vista}"]`);
}

/** Un cliente pide 2 × Espresso Mediano Colombia y 1 × Muffin para la mesa 4. */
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

function filaDe(page: Page, tabla: string, primeraCelda: string) {
  return page.locator(`${tabla} tbody tr`).filter({
    has: page.locator('td:first-child', { hasText: new RegExp(`^${primeraCelda}$`) }),
  });
}

test('CA-4: el admin inicia sesión, la sesión sigue al recargar y «Cerrar sesión» vuelve al login; login fallido con el mismo mensaje', async ({
  page,
}) => {
  await page.goto('/admin.html');

  await page.fill('#login-usuario', 'usuario-que-no-existe');
  await page.fill('#login-password', 'cualquiera');
  await page.click('#form-login button[type="submit"]');
  await expect(page.locator('#login-feedback')).not.toBeEmpty();
  const sinUsuario = await page.locator('#login-feedback').textContent();

  await page.fill('#login-usuario', 'admin');
  await page.fill('#login-password', 'contrasena-equivocada');
  await page.click('#form-login button[type="submit"]');
  await expect(page.locator('#login-feedback')).toHaveText(sinUsuario ?? '');

  await page.fill('#login-password', passwordDe('admin'));
  await page.click('#form-login button[type="submit"]');
  await expect(page.locator('#vista-panel')).toBeVisible();
  await expect(page.locator('#admin-user')).toHaveText('Sesión de admin · rol: ADMIN');

  await page.reload();
  await expect(page.locator('#vista-panel')).toBeVisible();

  await page.click('#btn-logout');
  await expect(page.locator('#vista-login')).toBeVisible();
  await expect(page.locator('#vista-panel')).toBeHidden();
});

for (const usuario of ['barista', 'mozo', 'cliente'] as const) {
  test(`CA-5: ${usuario} en admin.html ve «El panel es solo para administración.» con enlace a la barra y no se envía PanelAdmin`, async ({
    page,
  }) => {
    const operaciones = capturarOperaciones(page);
    await entrarAlPanel(page, usuario);

    const aviso = page.locator('#vista-sin-permiso');
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText('El panel es solo para administración.');
    await expect(aviso.getByRole('link', { name: 'Ir a la barra' })).toHaveAttribute('href', '/barra.html');
    await expect(aviso.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
    await expect(page.locator('#vista-panel')).toBeHidden();
    expect(operaciones.filter((o) => o.operationName === 'PanelAdmin')).toHaveLength(0);
  });
}

test('CA-6: la carga del panel y «Actualizar» llegan en un POST /graphql (PanelAdmin) y sin peticiones a /api', async ({
  page,
}) => {
  const operaciones = capturarOperaciones(page);
  const rest: string[] = [];
  page.on('request', (req) => {
    if (new URL(req.url()).pathname.startsWith('/api/')) rest.push(req.url());
  });

  await entrarAlPanel(page, 'admin');
  await expect(page.locator('#tabla-usuarios tbody tr')).toHaveCount(5);
  expect(operaciones.filter((o) => o.operationName === 'PanelAdmin')).toHaveLength(1);

  await page.click('#btn-refrescar');
  await expect.poll(() => operaciones.filter((o) => o.operationName === 'PanelAdmin').length).toBe(2);
  expect(rest).toEqual([]);
});

test('CA-7: «Pedidos» muestra id, mesa, estado, total y fecha; el «Resumen» muestra los últimos', async ({
  browser,
  page,
}) => {
  const id = await clienteEnviaPedido(browser);
  await entrarAlPanel(page, 'admin');

  await expect(filaDe(page, '#tabla-ultimos', id)).toContainText('Mesa 4');

  await abrirPestania(page, 'pedidos');
  const fila = filaDe(page, '#tabla-pedidos', id);
  await expect(fila).toContainText('Mesa 4');
  await expect(fila.locator('.badge')).toHaveText('PENDIENTE');
  await expect(fila).toContainText(/\$\s17\.220,00/);
});

test('CA-8: elegir EN_PREPARACION envía cambiarEstadoPedido con variables y la tabla muestra el estado nuevo', async ({
  browser,
  page,
}) => {
  const id = await clienteEnviaPedido(browser);
  const operaciones = capturarOperaciones(page);
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'pedidos');

  const fila = filaDe(page, '#tabla-pedidos', id);
  await fila.locator('select.sel-estado').selectOption('EN_PREPARACION');

  await expect(fila.locator('.badge')).toHaveText('EN_PREPARACION');
  const cambio = operaciones.find((o) => o.operationName === 'CambiarEstadoPanel');
  expect(cambio?.variables).toEqual({ id, estado: 'EN_PREPARACION' });
  expect(cambio?.query).not.toContain(id);
});

test('CA-9: una transición inválida muestra el message en #pedidos-feedback y el pedido sigue PENDIENTE', async ({
  browser,
  page,
}) => {
  const id = await clienteEnviaPedido(browser);
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'pedidos');

  const fila = filaDe(page, '#tabla-pedidos', id);
  await fila.locator('select.sel-estado').selectOption('LISTO');

  await expect(page.locator('#pedidos-feedback')).toHaveText(/No se puede pasar un pedido/);
  await expect(fila.locator('.badge')).toHaveText('PENDIENTE');
  await expect(fila.locator('select.sel-estado')).toHaveValue('PENDIENTE');
});

test('CA-10: «Productos» muestra los 20 productos con nombre, tipo, origen y precio', async ({ page }) => {
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'productos');

  await expect(page.locator('#tabla-productos tbody tr')).toHaveCount(20);
  const expreso = page.locator('#tabla-productos tbody tr').filter({ hasText: 'Espresso Mediano Colombia' });
  await expect(expreso).toContainText('EXPRESO');
  await expect(expreso).toContainText('Colombia');
  await expect(expreso).toContainText(/\$\s7\.360,00/);
});

test('CA-11: «Reportes» muestra la fila de Colombia y los KPIs; con desde posterior a hasta muestra el message', async ({
  browser,
  page,
}) => {
  await clienteEnviaPedido(browser);
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'reportes');

  const colombia = page.locator('#tabla-reporte tbody tr').filter({ hasText: 'Colombia' });
  await expect(colombia).toContainText('2');
  await expect(colombia).toContainText(/\$\s14\.720,00/);
  await expect(page.locator('#kpis-reportes')).toContainText(/\$\s14\.720,00/);
  await expect(page.locator('#kpis-reportes')).toContainText('Colombia');

  await page.fill('#reporte-desde', '2026-12-31');
  await page.fill('#reporte-hasta', '2026-01-01');
  await page.click('#btn-reporte');
  await expect(page.locator('#reporte-feedback')).toHaveText('La fecha desde no puede ser posterior a hasta.');
});

test('CA-12: el admin cambia el rol del mozo a BARISTA; su propio rol no cambia', async ({ page }) => {
  const operaciones = capturarOperaciones(page);
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'usuarios');

  const mozo = page.locator('#tabla-usuarios tbody tr').filter({
    has: page.locator('td:nth-child(2)', { hasText: /^mozo$/ }),
  });
  await mozo.locator('select.sel-rol').selectOption('BARISTA');
  await expect(mozo.locator('.badge')).toHaveText('BARISTA');
  const cambio = operaciones.find((o) => o.operationName === 'CambiarRolPanel');
  expect(cambio?.variables).toMatchObject({ rol: 'BARISTA' });

  const admin = page.locator('#tabla-usuarios tbody tr').filter({
    has: page.locator('td:nth-child(2)', { hasText: /^admin$/ }),
  });
  await admin.locator('select.sel-rol').selectOption('CLIENTE');
  await expect(page.locator('#usuarios-feedback')).toHaveText('No podés cambiar tu propio rol.');
  await expect(admin.locator('.badge')).toHaveText('ADMIN');
});

test('CA-13: probar la conexión con un host fuera de la lista blanca muestra «Host no permitido.»', async ({
  page,
}) => {
  const operaciones = capturarOperaciones(page);
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'herramientas');

  await page.fill('#conexion-host', '8.8.8.8; ls');
  await page.click('#form-conexion button[type="submit"]');

  await expect(page.locator('#salida-conexion')).toHaveText('Host no permitido.');
  const prueba = operaciones.find((o) => o.operationName === 'ProbarConexionPanel');
  expect(prueba?.variables).toEqual({ host: '8.8.8.8; ls' });
});

test('CA-15: subir un PNG muestra la url; un .txt muestra el error del servidor', async ({ page }) => {
  await entrarAlPanel(page, 'admin');
  await abrirPestania(page, 'productos');

  await page.setInputFiles('#archivo-subida', { name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await page.click('#form-upload button[type="submit"]');
  await expect(page.locator('#upload-feedback')).toHaveText(/^Imagen subida: \/uploads\/\S+\.png$/);

  await page.setInputFiles('#archivo-subida', {
    name: 'nota.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hola'),
  });
  await page.click('#form-upload button[type="submit"]');
  const feedback = page.locator('#upload-feedback');
  await expect(feedback).toHaveClass(/is-error/);
  await expect(feedback).not.toContainText('/uploads/');
  await expect(feedback).not.toBeEmpty();
});
