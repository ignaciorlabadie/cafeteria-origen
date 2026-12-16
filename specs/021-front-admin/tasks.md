---
description: "Tareas de la spec 021 · Panel de administración sobre GraphQL"
---

# Tareas: 021 · Panel de administración sobre GraphQL (`admin.html`)

Orden TDD: `test: 021 front admin (rojo)` y `feat: 021 front admin (verde)`. `[P]` = en paralelo.
Requisito previo: la corrección de la 022 (`fix/022-e2e`) mergeada en `dev`.

## Fase 1: Tests en rojo

- [x] T001 [P] [US1] `tests/front-admin.test.ts`: **CA-1** (`GET /admin.html`, orden de scripts, sin
  inline, sin los elementos quitados) y agregarlo al script `test` de `package.json`
- [x] T002 [P] [US1] `tests/front-admin.test.ts`: **CA-2** (sin `fetch(`, `innerHTML`, `/api`, `${`;
  operaciones con nombre)
- [x] T003 [P] [US1] `tests/front-admin.test.ts`: **CA-3** (cada operación válida contra el SDL,
  argumentos solo variables, pedidos sin `items`, productos sin `gramosCafe`)
- [x] T004 [P] [US5] `tests/unit/subir-imagen.test.ts`: **CA-14** con `node:vm` y un `fetch` falso;
  agregarlo al script `test`
- [x] T005 [P] [US1–US5] `e2e/admin.spec.ts`: **CA-4** a **CA-13** y **CA-15**
- [x] T006 Correr `npm test` y `npm run test:e2e`, confirmar el rojo y commitear

## Fase 2: Implementación en verde

- [x] T007 `graphql.js`: `window.subirImagen` (D1)
- [x] T008 `admin.html`: quitar producto, contraseña y diagnóstico; agregar `#vista-sin-permiso`,
  `#pedidos-feedback`, `#usuarios-feedback`, fechas del reporte; scripts en orden
- [x] T009 `admin.js`: operaciones constantes (D2), gate por rol (D3), render con `textContent`,
  selectores (D4), KPIs (D5), herramientas y subida
- [x] T010 Correr `npm run typecheck`, `npm test`, `npm run test:seguridad`, `npm run check:security`
  y `npm run test:e2e`; commitear el verde

## Fase 3: Cierre

- [ ] T011 `REST-VS-GRAPHQL.md`: carga del panel admin con GraphQL (SC-001, DevTools)
- [ ] T012 `ROADMAP.md`: 021 mergeada

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1, CA-2, CA-3 | `tests/front-admin.test.ts` (supertest + SDL) | T001–T003 |
| CA-14 | `tests/unit/subir-imagen.test.ts` | T004 |
| CA-4 a CA-13, CA-15 | `e2e/admin.spec.ts` | T005 |
