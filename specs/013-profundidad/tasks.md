---
description: "Tareas de la spec 013 · Profundidad máxima (falla 27)"
---

# Tareas: 013 · Profundidad máxima de las consultas

Orden TDD: `test: 013 profundidad (rojo)` y `feat: 013 profundidad (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-profundidad.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] **CA-1** (`query Siete` → código y mensaje exactos, sin `data`), **CA-2** (contador de SQL en 0), **CA-3** (con fragmentos)
- [ ] T003 [P] [US1] **CA-4** (mutación profunda; contar filas de `pedidos` antes y después), **CA-5** (profundidad 100 en < 1 s)
- [ ] T004 [P] [US2] **CA-6** (`query Seis` sin errores `GRAPHQL_VALIDATION_FAILED`), **CA-7** (`getIntrospectionQuery()` en test sin errores)
- [ ] T005 [P] Controles `GQL-03` y `GQL-04` en `scripts/check-security.ts` (D5)
- [ ] T006 Correr `npm run test:seguridad` y `check:security`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T007 `seguridad.ts`: `PROFUNDIDAD_MAXIMA`, `reglasDeValidacion` (D1) y `TRADUCCIONES` en `formatError` (D2)
- [ ] T008 `servidor.ts`: `validationRules: reglasDeValidacion`
- [ ] T009 Correr todas las baterías y commitear

## Fase 3: Cierre

- [ ] T010 `SEGURIDAD-GRAPHQL.md`: falla 27

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-5 | seguridad-profundidad.test.ts | T007, T008 |
| CA-6, CA-7 | seguridad-profundidad.test.ts | T007 |
