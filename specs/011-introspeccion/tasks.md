---
description: "Tareas de la spec 011 · Introspección (falla 25)"
---

# Tareas: 011 · Introspección y landing page cerradas en producción

Orden TDD: `test: 011 introspeccion (rojo)` y `feat: 011 introspeccion (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-introspeccion.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] **CA-1** (`__schema` con `crearEjecutor({ entorno: 'production' })` → `GRAPHQL_VALIDATION_FAILED`, sin `data.__schema`), **CA-2** (`__type`), **CA-3** (`__typename` funciona)
- [ ] T003 [P] [US1] **CA-4** (mini app Express con `crearMiddlewareGraphQL({ entorno: 'production' })`; `GET /graphql` con `Accept: text/html` no contiene `apollographql.com`)
- [ ] T004 [P] [US2] **CA-5** (`development` y `test` responden el esquema)
- [ ] T005 [P] **CA-6**: controles `GQL-01` y `GQL-02` en `scripts/check-security.ts` (plan.md, D4); hoy fallan
- [ ] T006 Correr `npm run test:seguridad` y `npm run check:security`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T007 `servidor.ts`: `introspection` y `plugins` según el entorno (D1)
- [ ] T008 `servidor.ts`: `crearMiddlewareGraphQL()` e `iniciarGraphQL()` sobre ella (D2)
- [ ] T009 Correr todas las baterías y commitear

## Fase 3: Cierre

- [ ] T010 `SEGURIDAD-GRAPHQL.md`: falla 25 (qué es, cómo se observó, corrección, test, reflexión) y entrada en `USO-DE-IA.md` si corresponde

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-3, CA-5 | seguridad-introspeccion.test.ts | T007 |
| CA-4 | seguridad-introspeccion.test.ts | T007, T008 |
| CA-6 | check:security | T007 |
