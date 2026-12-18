---
description: "Tareas de la spec 023 · Menú de mesa (React del TP3) migrado a GraphQL"
---

# Tareas: 023 · Menú de mesa (React del TP3) migrado a GraphQL

**Entrada**: `specs/023-menu-mesa-graphql/` (spec.md y plan.md)

Orden de commits: `spec: 023 menu mesa graphql` → `chore: 023 importar menu de mesa del TP3` →
`test: 023 menu mesa graphql (rojo)` → `feat: 023 menu mesa graphql (verde)`.

Si un test resulta incorrecto, **no se modifica para que pase**: primero se corrige la spec en un
commit propio (`spec: 023 corregir CA-n`).

## Formato: `[ID] [P?] [Historia] Descripción`

---

## Fase 1: Import (commit `chore`)

- [x] T001 Copiar `TP3_Programacion_4-main/frontend` a `menu-mesa/` sin `node_modules`, `dist`,
  `Dockerfile`, `nginx.conf` ni `.dockerignore`
- [x] T002 `cd menu-mesa && npm ci && npm test && npm run lint && npm run build`: todo en verde (138 tests)

## Fase 2: Tests en rojo (commit `test`)

- [x] T003 [P] `src/test/msw/handlers.graphql.ts`: `graphql.link('http://localhost:5173/graphql')` con
  `MenuProductos`, `CrearPedido` y `SeguirPedido`; `server.ts` los usa y se borran
  `handlers.productos.ts` y `handlers.pedidos.ts`
- [x] T004 [P] `src/test/msw/fixtures.ts`: fixtures del dominio sin `gramosCafe`, más
  `productosGraphql` y `pedidoGraphql` con la forma del SDL
- [x] T005 [P] [US1] `src/test/integration/graphql.test.ts`: **CA-1** (cuerpo `{ operationName, query,
  variables }` y `Content-Type`), **CA-3** (`errors` con HTTP 200 → `ErrorApi` con `message` y
  `codigo`), **CA-4** (HTTP 400 con `errors`, y 500 sin `errors` → `HTTP_500`), **CA-5** (red →
  `SIN_CONEXION`), **CA-6** (`data` fuera de esquema y JSON inválido → `ErrorContrato`)
- [x] T006 [P] [US1] `src/test/unit/fuente.test.ts`: **CA-7** (solo `src/api/graphql.ts` contiene
  `fetch(`; nadie usa `dangerouslySetInnerHTML` ni `innerHTML`)
- [x] T007 [P] [US2] `src/test/unit/operaciones.test.ts`: **CA-8** (`MenuProductos` sin `gramosCafe`
  y con los campos de la spec; las tres operaciones tienen nombre), **CA-10** (conversión `"5"` → 5,
  `EXPRESO` → `'expreso'`, pastelería sin tamaño ni variedad), **CA-11** (café sin `tamanio`, sin
  `variedad` o con id `"abc"` → no valida)
- [x] T008 [P] [US2] `src/test/integration/productosApi.test.ts` (reemplaza al REST): `getProductos`
  devuelve el dominio; **CA-12** (`errors` → `ErrorApi`)
- [x] T009 [P] [US2] `src/test/integration/MenuProductos.test.tsx` (mocks a `graphql`): **CA-9**
  (precio 7360 → «$7.360»; precio 9999 → «$9.999»), **CA-11** (respuesta fuera de contrato → alerta
  y Reintentar), **CA-12** (mensaje del servidor y Reintentar)
- [x] T010 [P] [US3] `src/test/integration/pedidosApi.test.ts` (reemplaza al REST): **CA-2**
  (variables exactas y `query` idéntica a la constante), **CA-14** (sin `mesaId`; `mesa: null`
  aceptada), **CA-17** (`SeguirPedido` con `{ id: "31" }`), **CA-18** (`pedido: null` → `ErrorApi`
  «No encontramos el pedido.»)
- [x] T011 [P] [US3] `src/test/integration/confirmarPedido.test.tsx` y `App.test.tsx` (mocks a
  `graphql`): **CA-13** (número, «pendiente» y total de la respuesta, incluido el 99999; carrito
  vacío), **CA-15** (`BAD_USER_INPUT` conserva el carrito; reintento OK), **CA-16** (mensaje con HTML
  como texto, sin `img`)
- [x] T012 [P] [US3] `src/test/components/ConfirmacionPedido.test.tsx` (mocks a `graphql`): **CA-17**
  («en preparación»), **CA-18** (conserva los datos anteriores)
- [x] T013 [P] [US3] `src/test/unit/estado.test.ts`: **CA-19** (las cinco etiquetas)
- [x] T014 [P] `src/test/unit/pedido.test.ts` (reemplaza `crearCuerpoPedido`): `crearVariablesPedido`
  arma `{ input: { mesaId?, items: [{ productoId: string, cantidad }] } }` (CA-2, CA-14)
- [x] T015 Borrar `pedidoSchema.test.ts` y `pedidoTypes.test.ts` (validaban el contrato REST, que
  ahora cubren T007 y T010)
- [x] T016 `npm test` en `menu-mesa/`: confirmar el **rojo** y commitear

## Fase 3: Implementación en verde (commit `feat`)

- [x] T017 `src/api/graphql.ts` (`consultar`, `ErrorApi`, `ErrorContrato`), `src/api/operaciones.ts`,
  `src/schemas/operaciones.ts`, `src/schemas/productoSchema.ts` y `pedidoSchema.ts` (dominio),
  `src/api/cliente.ts`, `src/domain/estado.ts` y `src/domain/pedido.ts`; borrar `src/schemas/error.ts`
- [x] T018 `ConfirmacionPedido.tsx` con `etiquetaEstado`; `vite.config.ts` con el proxy `/graphql`
  (`changeOrigin: false`); `README.md` de `menu-mesa/` actualizado
- [x] T019 `.github/workflows/ci.yml` (job `menu-mesa`) y `.dockerignore` (`menu-mesa`); correr
  `npm test`, `npm run lint` y `npm run build` en `menu-mesa/` y los checks de la raíz; commitear el verde

## Fase 4: Cierre

- [x] ~~T020 Adaptar `menu-mesa/e2e/` a la API GraphQL (`resetear`/`sembrar`) cuando existan la 004, la 005
  y el entorno E2E de la 022; medir en DevTools un `POST /graphql` por acción (SC-003)~~ → **movida a la
  022** (12/12): depende del entorno E2E que define esa spec. La 022 la incluye como tarea propia:
  `menu-mesa/playwright.config.ts` contra la API de este repo (hoy apunta a `../backend` del TP3),
  `menu-mesa/e2e/helpers.ts` con `resetear` y `sembrar` por `POST /graphql` (hoy usa
  `/__test__/reset` y `/__test__/seed` de REST) y la medición de SC-003.

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1, CA-3 a CA-6 | `integration/graphql.test.ts` | T005 |
| CA-7 | `unit/fuente.test.ts` | T006 |
| CA-8, CA-10, CA-11 | `unit/operaciones.test.ts` | T007 |
| CA-9, CA-11, CA-12 | `integration/MenuProductos.test.tsx`, `integration/productosApi.test.ts` | T008, T009 |
| CA-2, CA-14, CA-17, CA-18 | `integration/pedidosApi.test.ts`, `unit/pedido.test.ts` | T010, T014 |
| CA-13, CA-15, CA-16 | `integration/confirmarPedido.test.tsx`, `integration/App.test.tsx` | T011 |
| CA-17, CA-18 | `components/ConfirmacionPedido.test.tsx` | T012 |
| CA-19 | `unit/estado.test.ts` | T013 |
