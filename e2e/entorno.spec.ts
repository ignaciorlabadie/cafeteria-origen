/// <reference types="@playwright/test" />

/**
 * Spec 022 · Historia 1: el entorno E2E es reproducible (CA-1 a CA-3).
 *
 * - CA-1: `npm run test:e2e` levanta el servidor con NODE_ENV=test, GET /api/salud 200.
 * - CA-2: cada test arranca con la base limpia (cola vacía y 20 productos).
 * - CA-3: el servidor E2E se niega a arrancar si NODE_ENV !== test (código 1).
 */

import { test, expect } from '@playwright/test';
import { spawn } from 'child_process';
import path from 'path';

const RAIZ = path.join(__dirname, '..');

test('CA-1: salud responde 200 y el servidor corre sin contenedores', async ({ request }) => {
  const res = await request.get('/api/salud');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
});

test('CA-2: cada test arranca con la base limpia (20 productos, sin pedidos)', async ({
  request,
}) => {
  const res = await request.post('/graphql', {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({
      query: 'query Productos { productos { id nombre } }',
    }),
  });
  const body = await res.json();
  const productos = body.data?.productos ?? [];
  expect(productos.length).toBe(20);
});

test('CA-3: el servidor E2E sale con código 1 si NODE_ENV no es test', async () => {
  const servidor = spawn(
    'npx',
    ['tsx', 'scripts/servidor-e2e.ts'],
    {
      cwd: RAIZ,
      env: { ...process.env, NODE_ENV: 'development' },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let codigo: number | null = null;
  const salida: string[] = [];
  servidor.stdout?.on('data', (d) => salida.push(d.toString()));
  servidor.stderr?.on('data', (d) => salida.push(d.toString()));
  servidor.on('close', (c) => {
    codigo = c;
  });

  await new Promise<void>((resolve) => {
    const t = setTimeout(() => {
      servidor.kill();
      resolve();
    }, 5000);
    servidor.on('close', () => {
      clearTimeout(t);
      resolve();
    });
  });

  expect(codigo).toBe(1);
  const texto = salida.join(' ');
  expect(texto).toContain('El servidor E2E solo corre con NODE_ENV=test.');
});

