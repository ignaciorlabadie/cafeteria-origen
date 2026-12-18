---
description: "Tareas de la spec 018 · Tamaño máximo del cuerpo (falla 32)"
---

# Tareas: 018 · Tamaño máximo del cuerpo en /graphql

Orden TDD: `test: 018 tamano (rojo)` y `feat: 018 tamano (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-tamano.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] Supertest sobre `app`: **CA-1** (150 KB → 413 con el JSON exacto), **CA-2** (2 MB), **CA-3** (por partes, plan.md D3), **CA-4** (agente con sesión, sin token, 150 KB → 413 o 403)
- [ ] T003 [P] [US2] **CA-5** (90 KB → 200 y `data`), **CA-6** (las baterías del TP4 siguen en verde: se verifica con `npm test` y `test:seguridad`)
- [ ] T004 [P] **CA-7**: control `GQL-07` (D4)
- [ ] T005 Correr `npm run test:seguridad` y `check:security`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T006 `seguridad.ts`: `LIMITE_CUERPO_GRAPHQL` y `manejarCuerpoGrande()` (D1)
- [ ] T007 `app.ts`: `app.use('/graphql', express.json({ limit: LIMITE_CUERPO_GRAPHQL }), manejarCuerpoGrande)` antes del parser global (D2)
- [ ] T008 Correr todas las baterías y commitear

## Fase 3: Cierre

- [ ] T009 `SEGURIDAD-GRAPHQL.md`: falla 32

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-4 | seguridad-tamano.test.ts | T006, T007 |
| CA-5, CA-6 | seguridad-tamano.test.ts y baterías del TP4 | T007 |
| CA-7 | check:security | T007 |
