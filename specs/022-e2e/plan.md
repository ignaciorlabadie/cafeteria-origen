# Plan de implementación: 022 · Recorridos E2E con Playwright

**Rama**: `feature/022-e2e` | **Fecha**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

## Resumen

Un script que levanta la app real con PGlite y `NODE_ENV=test`, una configuración de Playwright en la
raíz que lo arranca, helpers para `resetear`/`sembrar` con CSRF y los recorridos: los dos del
enunciado, los heredados de la 019 y la 020, y la adaptación del menú de mesa (023). Sin dependencias
nuevas y sin tocar Docker.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| II · TDD trazable | rojo = tests + config + helpers (fallan porque el servidor E2E no existe); verde = servidor E2E + scripts |
| III · Seguridad | `resetear`/`sembrar` solo en test (CA-3); CSRF activo; valores en `variables` (CA-5) |
| VI · Pirámide | pocos E2E (los dos recorridos y los heredados); el resto ya está en unitarios y resolvers |
| Regla 10 y 11 | sin dependencias nuevas; sin cambios en `docker-compose.yml` ni `Dockerfile` |

## Estructura

```text
scripts/servidor-e2e.ts            # NUEVO: NODE_ENV=test obligatorio, driver PGlite, arranca src/server.ts
playwright.config.ts               # NUEVO: testDir e2e/, workers 1, webServer = servidor E2E
e2e/helpers.ts                     # NUEVO: tokenCsrf, operacion(), prepararBase(), iniciarSesion()
e2e/entorno.spec.ts                # NUEVO: CA-1 a CA-3
e2e/pedido-cliente.spec.ts         # NUEVO: CA-4 a CA-6
e2e/barra.spec.ts                  # NUEVO: CA-7, CA-8, 020 CA-3, CA-4, CA-7, CA-8
e2e/sitio.spec.ts                  # NUEVO: 019 CA-11, CA-13, CA-14
menu-mesa/playwright.config.ts     # CAMBIA: webServer[0] = servidor E2E de la raíz (cwd '..')
menu-mesa/e2e/helpers.ts           # CAMBIA: resetear/sembrar por POST /graphql con CSRF
menu-mesa/e2e/peticiones.spec.ts   # NUEVO: CA-10
package.json                       # CAMBIA: e2e:servidor, test:e2e, test:e2e:menu-mesa
tsconfig.json                      # CAMBIA (si hace falta): incluir e2e/ y playwright.config.ts en typecheck
README.md                          # CAMBIA: sección «Tests E2E»
```

## Decisiones

**D1 · PGlite y no Postgres en Docker.** La app en Docker corre con `NODE_ENV=development`, así que
no tiene `resetear`/`sembrar`, y la base no publica su puerto. Cambiar eso implica tocar
`docker-compose.yml` (regla 11). En cambio, la app ya acepta otro driver (`db.usarDriver`) y
`tests/setup/pglite.ts` crea la base desde el mismo `01-esquema.sql` con el rol `origen_app` (falla
24). `servidor-e2e.ts` importa ese setup y después `src/server.ts`:

```ts
if (process.env.NODE_ENV !== 'test') {
  console.error('El servidor E2E solo corre con NODE_ENV=test.');
  process.exit(1);
}
await import('../tests/setup/pglite');   // db.usarDriver(PGlite en memoria)
await import('../src/server');           // inicializarBase() + app.listen(config.port)
```

Los `import` dinámicos garantizan el orden: el driver queda puesto antes de `inicializarBase()`.

**D2 · `playwright.config.ts`.**

```ts
webServer: {
  command: 'npm run e2e:servidor',
  url: 'http://localhost:3000/api/salud',
  reuseExistingServer: false,           // un servidor viejo podría no estar en modo test
  env: { NODE_ENV: 'test', PORT: '3000', SESSION_SECRET: 'e2e-…', SEED_ADMIN_PASSWORD: '…',
         SEED_BARISTA_PASSWORD: '…', SEED_MOZO_PASSWORD: '…', SEED_CLIENTE_PASSWORD: '…' },
},
use: { baseURL: 'http://localhost:3000' },
workers: 1, fullyParallel: false,
projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
```

Las contraseñas viven en un módulo `e2e/credenciales.ts` que importan la config y los tests, para no
repetirlas. El script `e2e:servidor` es `node --import tsx scripts/servidor-e2e.ts`, sin prefijo
`NODE_ENV=test`: ese prefijo es sintaxis de sh y no corre en Windows; `NODE_ENV` llega por el `env`
del `webServer` (corrección del 16/12, CA-1).

**D3 · Helpers** (`e2e/helpers.ts`):

- `tokenCsrf(request)`: `GET /api/csrf-token` y devuelve el token (la cookie queda en el contexto).
- `operacion(request, nombre, query, variables)`: `POST /graphql` con `Content-Type: application/json`,
  `X-CSRF-Token` y `operationName`; si hay `errors`, lanza `Error(errors[0].message)`.
- `prepararBase(request)`: `mutation Resetear { resetear }` y `mutation Sembrar { sembrar }`. Se llama
  en `test.beforeEach`.
- `iniciarSesion(page, usuario)`: completa `#form-login` del sitio y espera «Hola, …».
- `capturarOperaciones(page)`: escucha `request` y guarda `{ operationName, query, variables }` de cada
  `POST /graphql` (CA-5, CA-6, CA-7, 020 CA-3, 020 CA-8, CA-10). `operationName` se toma del texto de
  la query (`query|mutation Nombre`), porque `consultar` (019 CA-1) manda solo `{ query, variables }`
  (corrección del 16/12).

**D4 · Dos contextos en CA-7.** `browser.newContext()` para la barista: cookies separadas de las del
cliente, como dos dispositivos.

**D5 · Reloj en 020 CA-8.** `page.clock.install()` antes de `goto`, y `page.clock.runFor(10_000)`.
Para "no se solapa", `page.route('**/graphql', …)` retiene la respuesta de `ColaBarra` hasta después
de avanzar el reloj; para el error, la ruta responde `route.abort()`.

**D6 · Menú de mesa (023 T020).** `menu-mesa/playwright.config.ts`: el primer `webServer` pasa a
`command: 'npm run e2e:servidor', cwd: '..', url: 'http://localhost:3000/api/salud'` con el mismo
`env` (importado de `../e2e/credenciales.ts`). El proxy de Vite ya apunta `/graphql` a
`localhost:3000`. `helpers.ts` reemplaza `/__test__/reset` y `/__test__/seed` por `prepararBase` contra
`http://localhost:3000`. Los tests de `menu-mesa/e2e/` no cambian: si alguno falla, se corrige primero
su spec (023), como dice `AGENTS.md`. El segundo `webServer` levanta el **build de producción**
(`npm run build` y `vite preview --port 5173 --strictPort`, sin reutilizar un servidor abierto):
`vite preview` hereda `server.proxy`, así que `/graphql` sigue yendo a `localhost:3000`. Con
`npm run dev`, `StrictMode` duplica los efectos y CA-10 contaría dos cargas (corrección del 16/12).

**D7 · Orden rojo → verde.** El commit en rojo trae tests, `playwright.config.ts`, helpers y el script
`test:e2e`; falla porque `e2e:servidor` no existe. El verde agrega `servidor-e2e.ts` y el script
`e2e:servidor`. Los tests heredados de la 019 prueban código ya mergeado: si alguno pasa en el rojo
por otra razón que el servidor, se anota en `USO-DE-IA.md` (como la entrada 13).

## Riesgos

- **La 020 no está mergeada**: la Historia 3 y la 5 fallan. Se implementa la 022 después de la 020; si
  no llega a tiempo, se mergea igual con esos tests marcados `test.fixme` **y se informa en el PR**
  (no se borran).
- **Selectores frágiles**: se prefieren roles y textos visibles (`getByRole`, `getByText`) y los ids que
  fijan las specs (`#pedido-feedback`, `#barra-feedback`, `#form-login`).
- **Puerto 3000 ocupado**: la app en Docker usa 8080 por defecto, así que no choca. Si alguien la
  publica en 3000, Playwright falla con un error claro.
- **PGlite no es Postgres**: el motor es el mismo PostgreSQL compilado a WebAssembly y ya lo usa
  `npm test`. La prueba manual con Docker de cada spec sigue valiendo.

## Verificación

```bash
npx playwright install chromium     # una vez
npm run test:e2e
cd menu-mesa && npm ci && cd .. && npm run test:e2e:menu-mesa
npm run typecheck && npm test       # no cambian
```
