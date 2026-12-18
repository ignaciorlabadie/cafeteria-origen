---
description: "Tareas de la spec 017 · Sugerencias y mensajes (falla 31)"
---

# Tareas: 017 · Sin sugerencias en producción y sin reflejar la entrada

Orden TDD: `test: 017 sugerencias (rojo)` y `feat: 017 sugerencias (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-sugerencias.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] Con `crearEjecutor({ entorno: 'production' })`: **CA-1**, **CA-2** (campo anidado y argumento), **CA-3** (sintaxis), **CA-4** (`__schema`; requiere la 011, si no está se marca `test.todo`), **CA-5** (profundidad 7 y, si la 015 está, `OPERATION_RESOLUTION_FAILURE`)
- [ ] T003 [P] [US2] En `development`, `test` y `production`: **CA-6** (variable `<b>X</b>`), **CA-7** (literal `<img …>`); verificar que `JSON.stringify(resultado)` no contiene el valor
- [ ] T004 [P] [US2] **CA-8** (`formatError` con un `GraphQLError` `BAD_USER_INPUT` con `path: ['crearPedido']` conserva el mensaje)
- [ ] T005 [P] [US3] **CA-9** (en `test`, `productoz` conserva «Did you mean»)
- [ ] T006 [P] Control `GQL-06` (D4)
- [ ] T007 Correr `npm run test:seguridad` y `check:security`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T008 `seguridad.ts`: `crearFormatError(entorno)` con las reglas de D1 y `formatError` compatible (D2)
- [ ] T009 `servidor.ts`: `formatError: crearFormatError(entorno)`
- [ ] T010 Correr todas las baterías (incluidos CA-11 a CA-13 de la 001 sin cambios) y commitear

## Fase 3: Cierre

- [ ] T011 `SEGURIDAD-GRAPHQL.md`: falla 31; `USO-DE-IA.md`: cerrar el pendiente de mensajes que reflejan la entrada

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-5 | seguridad-sugerencias.test.ts | T008, T009 |
| CA-6 a CA-8 | seguridad-sugerencias.test.ts | T008 |
| CA-9 | seguridad-sugerencias.test.ts | T008 |
