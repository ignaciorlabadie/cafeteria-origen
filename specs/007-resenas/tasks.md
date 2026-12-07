---
description: "Tareas de la spec 007 · Reseñas"
---

# Tareas: 007 · Reseñas

Orden TDD: `test: 007 resenas (rojo)` y `feat: 007 resenas (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/resenas.test.ts` al script `test`
- [ ] T002 [P] [US1] **CA-1** (3 reseñas, orden descendente, `creadaEn` ISO), **CA-2** (fila con `calificacion NULL` insertada con SQL no aparece)
- [ ] T003 [P] [US2] **CA-3** (perfil cliente → `autor: "cliente_prueba"`, primera de la lista), **CA-4** (los 4 roles; el perfil `mozo` lo agrega la 006 al arnés: si la 006 no está mergeada, se agrega acá), **CA-5** (anónimo → `UNAUTHENTICATED`, sin filas nuevas), **CA-6** (argumento `autor` → error de validación)
- [ ] T004 [P] [US3] **CA-7** (`""` y `"   "`), **CA-8** (501 rechaza, 500 acepta), **CA-9** (0, 6, -1), **CA-10** (`"  hola  "` → `"hola"`)
- [ ] T005 [P] [US4] **CA-11** (payload `<img src=x onerror=alert(1)>` vuelve idéntico), **CA-12** (`'); DROP TABLE comentarios; --` literal y la tabla sigue), **CA-13**
- [ ] T006 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T007 `comentarios.service.ts`: `listarResenas()` (D3) y `publicar()` (D2, D4)
- [ ] T008 `codegen.ts`: mapper de `Resena`; `npm run codegen`
- [ ] T009 [P] `Resena.ts` (puntaje desde `calificacion`, `creadaEn` ISO)
- [ ] T010 [P] `Query.ts`: `resenas`; `Mutation.ts`: `crearResena` (D1, D2)
- [ ] T011 Quitar `resenas` y `crearResena` de `pendientes.ts`; registrar `Resena`
- [ ] T012 Correr todas las baterías y commitear

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1, CA-2 | resenas.test.ts | T007, T009, T010 |
| CA-3 a CA-6 | resenas.test.ts | T010 |
| CA-7 a CA-10 | resenas.test.ts | T007, T010 |
| CA-11, CA-12 | resenas.test.ts | T007 |
| CA-13 | resenas.test.ts | T011 |
