---
description: "Tareas de la spec 015 · Batching deshabilitado (falla 29)"
---

# Tareas: 015 · Batching deshabilitado

Orden TDD: `test: 015 batching (rojo)` y `feat: 015 batching (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-batching.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] **CA-1** (arreglo de 2 → 400, `BAD_REQUEST`, mensaje en castellano), **CA-2** (10 `crearPedido`; ver plan.md D3), **CA-3** (arreglo de 1)
- [ ] T003 [P] [US1] **CA-4** (`operationName: "A"` ejecuta solo A), **CA-5** (dos operaciones sin `operationName` → 400, `BAD_REQUEST`, mensaje exacto y `console.error` sin llamar)
- [ ] T004 [P] [US1] **CA-6**: control `GQL-05` en `scripts/check-security.ts` (patrón `/allowBatchedHttpRequests:\s*false/` en `src/graphql/servidor.ts`)
- [ ] T005 [P] [US2] **CA-7** (objeto con una operación → 200)
- [ ] T006 Correr `npm run test:seguridad` y `check:security`; confirmar que fallan CA-1 (mensaje en inglés) y CA-6, y commitear

## Fase 2: Implementación (commit verde)

- [ ] T007 `servidor.ts`: `allowBatchedHttpRequests: false` (D1)
- [ ] T008 `seguridad.ts`: traducción del mensaje (D2) y `OPERATION_RESOLUTION_FAILURE` → `BAD_REQUEST` (D2b)
- [ ] T009 Correr todas las baterías y commitear

## Fase 3: Cierre

- [ ] T010 `SEGURIDAD-GRAPHQL.md`: falla 29

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-3 | seguridad-batching.test.ts | T007, T008 |
| CA-4, CA-7 | seguridad-batching.test.ts | — (comportamiento de Apollo, regresión) |
| CA-5 | seguridad-batching.test.ts | T008 |
| CA-6 | check:security | T007 |
