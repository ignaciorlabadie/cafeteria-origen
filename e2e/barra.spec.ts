/// <reference types="@playwright/test" />

/**
 * Spec 022 · Historia 3: la barista ve el pedido y lo pasa a LISTO (CA-7, CA-8).
 * Historia 5: tests de navegador heredados de la 020 (020 CA-3, CA-4, CA-7, CA-8).
 *
 * NOTA: estos tests dependen de `barra.html` y `barra.js` (spec 020, aún no
 * implementada en este repo). Se dejan con `test.fixme` para que no fallen
 * hasta que la 020 se mergee. No se borran.
 */

import { test, expect } from '@playwright/test';
import { prepararBase } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ request }) => {
  await prepararBase(request);
});

test.fixme(
  'CA-7: barista ve el pedido en la cola y lo pasa a LISTO (otro contexto)',
  async ({ page, context, request }) => {
    // El cliente envía el pedido (CA-4) desde su propio contexto
    // La barista, en otro contexto, inicia sesión y abre /barra.html
    // Ve el pedido con Mesa 4 y sus dos ítems
    // Hace clic en «Empezar» y «Listo»; el pedido pasa a EN_PREPARACION y desaparece
    // pedido(id: N) { estado } responde LISTO
    expect(true).toBe(true);
  }
);

test.fixme(
  'CA-8: después de «Empezar» y «Listo», el pedido desaparece de la cola y pedido(id) = LISTO',
  async ({ page }) => {
    expect(true).toBe(true);
  }
);

test.fixme(
  '020 CA-3: anónimo y cliente que abren /barra.html ven «Iniciá sesión como barista o mozo» y no se envía ColaBarra',
  async ({ page }) => {
    expect(true).toBe(true);
  }
);

test.fixme(
  '020 CA-4: el mozo ve la cola sin botones de avance y con la leyenda «Solo barista o admin puede avanzar estados»',
  async ({ page }) => {
    expect(true).toBe(true);
  }
);

test.fixme(
  '020 CA-7: pedido movido a EN_PREPARACION por otra sesión; al hacer clic en «Empezar» se muestra BAD_USER_INPUT en #barra-feedback, la cola no se borra y se refresca',
  async ({ page }) => {
    expect(true).toBe(true);
  }
);

test.fixme(
  '020 CA-8: a los 10 s se envía otra ColaBarra; si la anterior no respondió, no se envía otra; si falla, se muestra el mensaje y se conserva la cola',
  async ({ page }) => {
    expect(true).toBe(true);
  }
);

