---
description: "Tareas de la spec 008 · Sesión por GraphQL"
---

# Tareas: 008 · Sesión por GraphQL

Orden TDD: `test: 008 sesion (rojo)` y `feat: 008 sesion (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/sesion.test.ts` y `tests/graphql/sesion-http.test.ts` al script `test`
- [ ] T002 Actualizar `tests/graphql/arnes.ts`: `contextoDe()` con `ip` y `sesion` simulada (plan.md, D6)
- [ ] T003 [P] [US1] `sesion-http.test.ts` (Supertest, usuario creado con `crearUsuarioDePrueba`): **CA-1** (cookies `sid` HttpOnly y `csrf`), **CA-2** (`yo` con la cookie y el token), **CA-3** (segundo login → `sid` distinto y el viejo da `yo: null`)
- [ ] T004 [P] [US1] `sesion.test.ts` (arnés): **CA-4** (el JSON de la respuesta no contiene `password` ni `$2`)
- [ ] T005 [P] [US2] **CA-5**, **CA-6** (mismo código y mensaje exactos), **CA-7** (vacíos y largos)
- [ ] T006 [P] [US3] **CA-8** (6.º intento correcto → `TOO_MANY_REQUESTS`), **CA-9** (6 alias incorrectos en una mutación: un error y un intento; la 6.ª petición así → `TOO_MANY_REQUESTS`), **CA-10** (5 cuentas distintas desde la misma IP), **CA-11** (reinicio tras éxito), **CA-12** (con `ahora` + 15 min, usando el servicio directamente)
- [ ] T007 [P] [US4] `sesion-http.test.ts`: **CA-13** (logout borra cookies y `yo` → `null`), **CA-15** (sin token → 403 y la sesión sigue); `sesion.test.ts`: **CA-14** (anónimo → `true`), **CA-16**
- [ ] T008 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T009 `src/services/intentos.service.ts` (D2)
- [ ] T010 `contexto.ts` y `servidor.ts` (Modelo, D1)
- [ ] T011 `errores.ts`: `credencialesInvalidas()`
- [ ] T012 `Mutation.ts`: `login` (D3) y `logout` (D5); quitar ambos de `pendientes.ts`
- [ ] T013 Correr todas las baterías (incluida la de fuerza bruta del TP4) y commitear

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-3 | sesion-http.test.ts | T010, T012 |
| CA-4 a CA-7 | sesion.test.ts | T011, T012 |
| CA-8 a CA-12 | sesion.test.ts | T009, T012 |
| CA-13, CA-15 | sesion-http.test.ts | T010, T012 |
| CA-14, CA-16 | sesion.test.ts | T012 |
