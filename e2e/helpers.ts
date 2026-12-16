/**
 * Helpers para pruebas E2E de Cafetería Origen (spec 022).
 *
 * Toda la interacción con la API va por POST /graphql con operaciones
 * con nombre y valores en `variables`, igual que el front (js/graphql.js).
 * Nunca se interpolan valores en el texto de la consulta.
 */

import type { APIRequestContext, APIResponse, Page } from '@playwright/test';

import { passwordDe, type UsuarioE2E } from './credenciales';

const ENDPOINT = '/graphql';

/**
 * Pide el token anti-CSRF del TP4 y lo guarda en el contexto de la página
 * (la cookie `csrf` queda lista para el double-submit).
 */
export async function tokenCsrf(request: APIRequestContext): Promise<string | null> {
  const res = await request.get('/api/csrf-token');
  if (!res.ok()) return null;
  const body = await res.json();
  return body.token ?? body.csrfToken ?? null;
}

/**
 * Ejecuta una operación GraphQL con CSRF. Si hay `errors` en el cuerpo,
 * lanza un Error con el message (aunque el HTTP sea 200).
 */
export async function operacion(
  request: APIRequestContext,
  nombre: string,
  query: string,
  variables?: Record<string, unknown>
): Promise<unknown> {
  const token = await tokenCsrf(request);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['X-CSRF-Token'] = token;

  const res: APIResponse = await request.post(ENDPOINT, {
    headers,
    data: JSON.stringify({ query, variables, operationName: nombre }),
  });

  const body = await res.json();
  if (body.errors && body.errors.length > 0) {
    throw new Error(body.errors[0].message ?? 'Error de GraphQL');
  }
  return body.data;
}

/**
 * Antes de cada test: `resetear` y `sembrar` por POST /graphql con CSRF,
 * igual que lo haría el front. La base queda con los 20 productos y sin pedidos.
 */
export async function prepararBase(request: APIRequestContext): Promise<void> {
  await operacion(request, 'Resetear', 'mutation Resetear { resetear }');
  await operacion(request, 'Sembrar', 'mutation Sembrar { sembrar }');
}

/**
 * Inicia sesión en el sitio completando #form-login y esperando «Hola, …».
 * La contraseña sale de e2e/credenciales.ts (la misma que se sembró).
 */
export async function iniciarSesion(page: Page, usuario: UsuarioE2E): Promise<boolean> {
  await page.goto('/');
  await page.fill('#login-usuario', usuario);
  await page.fill('#login-contrasena', passwordDe(usuario));
  await page.click('#form-login button[type="submit"]');

  // Espera a que el formulario de login se oculte (sesión activa)
  await page.waitForFunction(() => {
    const login = document.querySelector('#form-login') as HTMLElement | null;
    return login && login.hidden;
  }, { timeout: 5000 });

  return true;
}

/** Nombre de la operación según su texto: `query Nombre` o `mutation Nombre`. */
export function nombreDeOperacion(query: string | null): string | null {
  const coincidencia = /^\s*(?:query|mutation)\s+([A-Za-z_][A-Za-z0-9_]*)/.exec(query ?? '');
  return coincidencia?.[1] ?? null;
}

/**
 * Captura todas las peticiones POST /graphql realizadas por la página.
 * Devuelve un array de { operationName, query, variables }. El front
 * (019 CA-1) manda solo { query, variables }: el nombre se lee de la query.
 */
export function capturarOperaciones(page: Page): Array<{
  operationName: string | null;
  query: string | null;
  variables: Record<string, unknown> | null;
}> {
  const operaciones: Array<{
    operationName: string | null;
    query: string | null;
    variables: Record<string, unknown> | null;
  }> = [];

  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().endsWith(ENDPOINT)) {
      const postData = req.postData();
      if (!postData) return;
      try {
        const cuerpo = JSON.parse(postData);
        operaciones.push({
          operationName: cuerpo.operationName ?? nombreDeOperacion(cuerpo.query ?? null),
          query: cuerpo.query ?? null,
          variables: cuerpo.variables ?? null,
        });
      } catch {
        /* no es JSON */
      }
    }
  });

  return operaciones;
}
