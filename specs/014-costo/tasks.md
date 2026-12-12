---
description: "Tareas de la spec 014 · Costo máximo y limit en las listas (falla 28)"
---

# Tareas: 014 · Costo máximo por operación y `limit` en las listas

Orden TDD: `test: 014 costo (rojo)` y `feat: 014 costo (verde)`. `[P]` = se puede hacer en paralelo.

## Fase 1: Setup y tests en rojo

- [ ] T001 Actualizar el bloque `graphql` de `specs/001-esquema-base/spec.md` con `limit` y `offset` en `Mesa.pedidos`, `productos`, `pedidos`, `resenas` y `usuarios` (plan, D6)
- [ ] T002 Agregar `tests/graphql/seguridad-costo.test.ts` al script `test:seguridad`
- [ ] T003 [P] [US1] `tests/unit/costo.test.ts`: `calcularCosto` da los ocho valores de la tabla de la spec (100, 50, 4 200, 2 100, 5 102, 9 999, 10 200, 410 200), con fragmentos y variables
- [ ] T004 [P] [US1] **CA-1** (código, mensaje, sin `data`), **CA-2** (`consultasEjecutadas()` en 0), **CA-3** (99 pasa, 100 no), **CA-4** (variables)
- [ ] T005 [P] [US1] **CA-5** (fragmento con nombre y en línea), **CA-6** (mutación cara, contar filas de `pedidos` antes y después), **CA-7** (anónimo recibe `TOO_MANY_REQUESTS`)
- [ ] T006 [P] [US1] **CA-8** con Supertest: `POST /graphql` con `query Cara` → HTTP 400
- [ ] T007 [P] [US2] `tests/graphql/paginacion.test.ts`: **CA-9** y **CA-10** (sembrar 60 reseñas), **CA-11** (las cinco listas con `limit: 2`), **CA-14** (`offset` grande → `[]`)
- [ ] T008 [P] [US2] **CA-12** (`limit` 0, 101 y 1000, sin SQL de la lista) y **CA-13** (`offset` −1)
- [ ] T009 [P] [US3] **CA-15** (operaciones del front y `ColaBarra` sin `TOO_MANY_REQUESTS`; 20 productos), **CA-16** (introspección), **CA-17** (`query Seis`)
- [ ] T010 [P] Controles `GQL-11` y `GQL-12` en `scripts/check-security.ts` (plan, D8)
- [ ] T011 Correr `npm test`, `npm run test:seguridad` y `npm run check:security`, confirmar el rojo (incluido el CA-2 de la 001) y commitear

## Fase 2: Implementación (commit verde)

- [ ] T012 `schema.graphql` con el SDL de la spec y `npm run codegen`
- [ ] T013 `src/tipos.ts`: `Pagina`; servicios con `LIMIT`/`OFFSET` parametrizados (plan, D4)
- [ ] T014 `validacion.ts`: `paginacionSchema` y `pagina()` (D5); resolvers de `Query` y `Mesa` la usan
- [ ] T015 `seguridad.ts`: constantes, `calcularCosto` (D2) y `pluginDeCosto` (D1, D3)
- [ ] T016 `servidor.ts`: `pluginDeCosto` en todos los entornos
- [ ] T017 Correr todas las baterías y `npm run typecheck`, y commitear

## Fase 3: Cierre

- [ ] T018 `SEGURIDAD-GRAPHQL.md`: falla 28 (qué es, cómo se observó con `query Cara`, cómo se corrigió, qué test la cubre, qué cambiaría en un proyecto real)
- [ ] T019 `ROADMAP.md`: 014 mergeada

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-7 | seguridad-costo.test.ts, costo.test.ts | T015, T016 |
| CA-8 | seguridad-costo.test.ts (Supertest) | T015 (D3) |
| CA-9 a CA-14 | paginacion.test.ts | T012 a T014 |
| CA-15 a CA-17 | seguridad-costo.test.ts | T015 |
| CA-2 de la 001 | esquema.test.ts | T001, T012 |
