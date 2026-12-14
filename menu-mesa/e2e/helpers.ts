/// <reference types="@playwright/test" />

/**
 * Helpers para pruebas E2E del menú de mesa (spec 023, adaptado a GraphQL por la 022).
 *
 * Toda la interacción con la API va por POST /graphql con operaciones con nombre
 * y valores en `variables`. Reemplaza los viejos endpoints /__test__/reset y
 * /__test__/seed de la versión REST.
 */

import type { APIRequestContext } from '@playwright/test';

const ENDPOINT = 'http://localhost:3000/graphql';

/**
 * Pide el token anti-CSRF del TP4.
 */
async function tokenCsrf(request: APIRequestContext): Promise<string | null> {
  const res = await request.get('http://localhost:3000/api/csrf-token');
  if (!res.ok()) return null;
  const body = await res.json();
  return body.token ?? body.csrfToken ?? null;
}

/**
 * Ejecuta una operación GraphQL con CSRF.
 */
async function operacion(
  request: APIRequestContext,
  nombre: string,
  query: string
): Promise<unknown> {
  const token = await tokenCsrf(request);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['X-CSRF-Token'] = token;

  const res = await request.post(ENDPOINT, {
    headers,
    data: JSON.stringify({ query, operationName: nombre }),
  });

  const body = await res.json();
  if (body.errors && body.errors.length > 0) {
    throw new Error(body.errors[0].message ?? 'Error de GraphQL');
  }
  return body.data;
}

/**
 * Antes de cada test: `resetear` y `sembrar` por POST /graphql con CSRF.
 * La base queda con los 20 productos y sin pedidos.
 */
export async function reiniciarPedidos(request: APIRequestContext): Promise<void> {
  await operacion(request, 'Resetear', 'mutation Resetear { resetear }');
  await operacion(request, 'Sembrar', 'mutation Sembrar { sembrar }');
}

