/**
 * Spec 022 · Historia 4: tests de navegador heredados de la 019 (CA-11, CA-13, CA-14).
 *
 * El nombre de cada test empieza con su criterio de origen (`019 CA-11: …`).
 */

import { test, expect } from '@playwright/test';
import { passwordDe } from './credenciales';
import { prepararBase } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ request }) => {
  await prepararBase(request);
});

test('019 CA-11: mesa inexistente (99) rechaza el pedido, feedback con message, carrito conserva ítems', async ({
  page,
}) => {
  await page.goto('/');

  // Agrega un producto al carrito
  const muffin = page.locator('.product-card').filter({ hasText: 'Muffin de chocolate' });
  await muffin.getByRole('button', { name: 'Agregar' }).click();

  // Escribe una mesa que no existe (99) y envía
  await page.fill('#pedido-mesa', '99');
  await page.click('#form-pedido button[type="submit"]');

  // Feedback con el message del servidor (BAD_USER_INPUT)
  const feedback = page.locator('#pedido-feedback');
  await expect(feedback).toHaveText(/La mesa indicada no existe\./);

  // El carrito conserva su ítem
  await expect(page.locator('#carrito .cart-item')).toHaveCount(1);
});

test('019 CA-13: anónimo ve login y no formulario de reseña; al entrar como cliente ve «Hola, …», formulario y «Salir»; login fallido mismo mensaje', async ({
  page,
}) => {
  await page.goto('/');

  // Anónimo: ve el formulario de login y no el de reseña
  await expect(page.locator('#form-login')).toBeVisible();
  await expect(page.locator('#form-resena')).toBeHidden();

  // Intenta login fallido con usuario inexistente
  await page.fill('#login-usuario', 'usuario-que-no-existe-xyz');
  await page.fill('#login-contrasena', 'cualquiera');
  await page.click('#form-login button[type="submit"]');
  await page.waitForTimeout(500);
  const mensajeUsuarioInexistente = await page.locator('#login-feedback').textContent();

  // Intenta login fallido con contraseña incorrecta
  await page.fill('#login-usuario', 'cliente');
  await page.fill('#login-contrasena', 'contraseña-equivocada');
  await page.click('#form-login button[type="submit"]');
  await page.waitForTimeout(500);
  const mensajeContrasenaIncorrecta = await page.locator('#login-feedback').textContent();

  // El mismo mensaje para ambos casos (y no vacío)
  expect(mensajeUsuarioInexistente).toBeTruthy();
  expect(mensajeUsuarioInexistente).toBe(mensajeContrasenaIncorrecta);

  // Login correcto como cliente
  await page.fill('#login-usuario', 'cliente');
  await page.fill('#login-contrasena', passwordDe('cliente'));
  await page.click('#form-login button[type="submit"]');

  // Ahora ve «Hola, …», el formulario de reseña y «Salir»
  await expect(page.locator('#form-login')).toBeHidden();
  await expect(page.locator('#form-resena')).toBeVisible();
  await expect(page.locator('#sesion-usuario')).toHaveText('cliente');
  await expect(page.locator('#btn-salir')).toHaveText('Salir');
});

test('019 CA-14: reseña con <b>hola</b> se ve como texto literal, sin elemento <b> en #lista-resenas', async ({
  page,
}) => {
  await page.goto('/');

  // Inicia sesión como cliente para poder dejar reseña
  await page.fill('#login-usuario', 'cliente');
  await page.fill('#login-contrasena', passwordDe('cliente'));
  await page.click('#form-login button[type="submit"]');

  await page.waitForFunction(() => {
    const login = document.querySelector('#form-login') as HTMLElement | null;
    return login && login.hidden;
  }, { timeout: 5000 });

  // Escribe una reseña con HTML en el texto
  await page.fill('#resena-texto', '<b>hola</b>');
  await page.selectOption('#resena-calificacion', '5');
  await page.click('#form-resena button[type="submit"]');

  // Feedback de éxito
  await expect(page.locator('#resena-feedback')).toHaveText(/¡Gracias por tu reseña!/);

  // La reseña se ve como texto literal, sin elemento <b>
  const lista = page.locator('#lista-resenas');
  await expect(lista.locator('b')).toHaveCount(0);
  await expect(lista).toContainText('<b>hola</b>');
});

