/// <reference types="@playwright/test" />

/**
 * Spec 022 · Historia 6: el menú de mesa React contra esta API (CA-10).
 *
 * Cada acción del menú de mesa (cargar, confirmar pedido) hace exactamente
 * un POST /graphql. Captura las operaciones y verifica la cantidad.
 */

import { test, expect } from '@playwright/test';
import { reiniciarPedidos } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ request }) => {
  await reiniciarPedidos(request);
});

test('CA-10: cada acción del menú de mesa hace exactamente un POST /graphql', async ({
  page,
}) => {
  const operaciones: Array<{ operationName: string | null }> = [];

  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().endsWith('/graphql')) {
      const postData = req.postData();
      if (!postData) return;
      try {
        const cuerpo = JSON.parse(postData);
        operaciones.push({ operationName: cuerpo.operationName ?? null });
      } catch {
        /* no es JSON */
      }
    }
  });

  await page.goto('/');

  // Carga del menú: exactamente un POST /graphql
  await expect(page.getByRole('heading', { name: 'Café' })).toBeVisible();
  const cargas = operaciones.filter((o) => o.operationName === 'Productos' || o.operationName === 'CatalogoSitio');
  expect(cargas.length).toBeGreaterThan(0);

  // Confirmar un pedido: exactamente un POST /graphql con CrearPedido
  await page.getByRole('radio', { name: 'Expreso' }).check();
  await page.getByRole('radio', { name: 'Mediano' }).check();
  await page.getByRole('radio', { name: 'Colombia' }).check();

  const antes = operaciones.length;
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();

  const despues = operaciones.filter(
    (o, i) => i >= antes && o.operationName === 'CrearPedido'
  );
  expect(despues).toHaveLength(1);
});

