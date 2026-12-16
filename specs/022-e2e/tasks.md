---
description: "Tareas de la spec 022 · Recorridos E2E con Playwright"
---

# Tareas: 022 · Recorridos E2E con Playwright contra la API real

Orden TDD: `test: 022 e2e (rojo)` y `feat: 022 e2e (verde)`. `[P]` = se puede hacer en paralelo.
Requisito previo: la 020 mergeada en `dev`.

## Fase 1: Setup y tests en rojo

- [ ] T001 `e2e/credenciales.ts` y `playwright.config.ts` (plan, D2); script `test:e2e` en `package.json`
- [ ] T002 `e2e/helpers.ts`: `tokenCsrf`, `operacion`, `prepararBase`, `iniciarSesion`, `capturarOperaciones` (D3)
- [ ] T003 [P] [US1] `e2e/entorno.spec.ts`: **CA-1** (`/api/salud` 200), **CA-2** (sin pedidos y 20 productos después de `prepararBase`), **CA-3** (correr el script con `NODE_ENV=development` con `child_process` → código 1 y el mensaje)
- [ ] T004 [P] [US2] `e2e/pedido-cliente.spec.ts`: **CA-4** (mensaje y carrito vacío), **CA-5** (una `CrearPedido`, valores en `variables`), **CA-6** (una `CatalogoSitio` sin `gramosCafe`)
- [ ] T005 [P] [US3] `e2e/barra.spec.ts`: **CA-7** (dos contextos, una `ColaBarra`) y **CA-8** (Empezar → Listo → `pedido(id)` en `LISTO`)
- [ ] T006 [P] [US5] `e2e/barra.spec.ts`: **020 CA-3**, **020 CA-4**, **020 CA-7** y **020 CA-8** (reloj y `page.route`, D5)
- [ ] T007 [P] [US4] `e2e/sitio.spec.ts`: **019 CA-11**, **019 CA-13** y **019 CA-14**
- [ ] T008 [P] [US6] `menu-mesa/playwright.config.ts` y `menu-mesa/e2e/helpers.ts` (D6); `menu-mesa/e2e/peticiones.spec.ts` con **CA-10**; script `test:e2e:menu-mesa`
- [ ] T009 Correr `npm run test:e2e` y `npm run test:e2e:menu-mesa`, confirmar el rojo (falta `e2e:servidor`) y commitear

## Fase 2: Implementación (commit verde)

- [ ] T010 `scripts/servidor-e2e.ts` (D1) y script `e2e:servidor`
- [ ] T011 Incluir `e2e/` y `playwright.config.ts` en el `typecheck` si `tsconfig.json` no los toma
- [ ] T012 Correr `npm run test:e2e`, `npm run test:e2e:menu-mesa`, `npm run typecheck`, `npm test`, `npm run test:seguridad` y `npm run check:security`, y commitear

## Fase 3: Cierre

- [ ] T013 `README.md`: sección «Tests E2E» (instalar Chromium, comandos, qué levanta, sin Docker)
- [ ] T014 Marcar como cubiertos los CA de la 019 (Excepciones), la T011 de la 020 y la T020 de la 023; `ROADMAP.md`: 022 mergeada

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-3 | e2e/entorno.spec.ts | T010 |
| CA-4 a CA-6, 019 CA-12 | e2e/pedido-cliente.spec.ts | T010 |
| CA-7, CA-8, 020 CA-3 a CA-8 | e2e/barra.spec.ts | T010 (y la 020) |
| 019 CA-11, CA-13, CA-14 | e2e/sitio.spec.ts | T010 (y la 019) |
| CA-9, CA-10 | menu-mesa/e2e/*.spec.ts | T008, T010 |

## Fase 4: Corrección (16/12)

Los E2E se mergearon sin haber corrido en verde: cinco fallaban y la Historia 3 y la Historia 5 eran
`test.fixme` vacíos. Orden: `spec: 022 corregir …` → `test: 022 … (rojo)` → `feat: 022 … (verde)`.

- [x] T015 Spec: CA-1 multiplataforma, CA-4 con espacio no separable, CA-5/CA-6 leen el nombre del
  texto de la query, contraseñas desde `e2e/credenciales.ts`
- [x] T016 `e2e/credenciales.ts` con las contraseñas; `playwright.config.ts` las importa
- [x] T017 `capturarOperaciones` toma el nombre de la query; `iniciarSesion` usa `credenciales.ts`
- [x] T018 Corregir CA-4 (U+00A0), 019 CA-12 (capturar antes de enviar), 019 CA-13 (`await`) y
  019 CA-14 (contraseña sembrada)
- [x] T019 Implementar CA-7, CA-8 y 020 CA-3, CA-4, CA-7, CA-8 en `e2e/barra.spec.ts` (sin `fixme`)
- [x] T020 Script `e2e:servidor` sin prefijo `NODE_ENV=` (CA-1 en Windows); correr `npm run test:e2e`
- [x] T021 Spec y plan: CA-10 con los nombres `MenuProductos`/`CrearPedido`, exactamente un POST por
  acción, medido sobre el build de producción del menú de mesa
- [ ] T022 `menu-mesa/e2e/peticiones.spec.ts`: CA-10 exige `['MenuProductos']` y `['CrearPedido']`
- [ ] T023 `menu-mesa/playwright.config.ts`: `npm run build` + `vite preview --port 5173 --strictPort`
