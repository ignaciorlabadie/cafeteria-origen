---
description: "Tareas de la spec 001 · Esquema base de la API GraphQL"
---

# Tareas: 001 · Esquema base de la API GraphQL

**Entrada**: `specs/001-esquema-base/` (spec.md y plan.md)

**Tests**: obligatorios (constitución, principio II). Orden TDD estricto en dos commits:

1. `test: 001 esquema base (rojo)` → fases 1 y 2 (setup + todos los tests). Se corren y **fallan**.
2. `feat: 001 esquema base (verde)` → fases 3 a 9 (implementación). Todos los tests en verde.

Si un test de la fase 2 resulta incorrecto, **no se modifica para que pase**: primero se corrige la
spec en un commit propio (`spec: 001 corregir CA-n`).

## Formato: `[ID] [P?] [Historia] Descripción`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes).
- **[USn]**: historia de `spec.md` (US1 a US7).

---

## Fase 1: Setup (va en el commit rojo)

- [ ] T001 Agregar el script `"codegen": "graphql-codegen --config codegen.ts"` en `package.json`
- [ ] T002 Agregar `tests/graphql/errores.test.ts tests/graphql/seguridad.test.ts tests/graphql/esquema.test.ts tests/graphql/http.test.ts` al script `test` de `package.json`
- [ ] T003 [P] Copiar el contrato a `src/graphql/schema.graphql` y `src/graphql/schema.test.graphql` (con el SDL de `spec.md`, sección *Contrato*)

---

## Fase 2: Tests en rojo (commit `test: 001 esquema base (rojo)`)

**Objetivo**: un test por criterio, con el nombre empezando por su `CA-n`. Ninguno puede pasar antes de la fase 3.

- [ ] T004 [P] Crear el arnés `tests/graphql/arnes.ts`: `ejecutar(operacion, variables, perfil)` con `server.executeOperation` y los perfiles de `plan.md` (sección *Modelo*, perfiles del arnés); usa `crearServidorGraphQL()` de `src/graphql/servidor.ts`
- [ ] T005 [P] [US2] Tests unitarios del control de roles en `tests/graphql/errores.test.ts`: **CA-8** (sin sesión → `UNAUTHENTICATED`, mensaje «Necesitás iniciar sesión.»), **CA-9** (cliente pide `ADMIN` → `FORBIDDEN`), **CA-10** (admin pasa y recibe su usuario)
- [ ] T006 [P] [US3] Tests unitarios de `formatError` en `tests/graphql/seguridad.test.ts`: **CA-11** (cada uno de los cinco códigos esperados conserva mensaje y código), **CA-12** (error con SQL en el mensaje → `INTERNAL_SERVER_ERROR`, «Error interno del servidor.», sin `stacktrace` ni texto original), **CA-13** (el detalle se registra con `console.error`, espiado con `vi.spyOn`)
- [ ] T007 [P] [US1] Tests de esquema en `tests/graphql/esquema.test.ts`: **CA-2** (el esquema publicado contiene todos los tipos, enums, inputs y campos del contrato de `spec.md` con la misma nulabilidad; el test lee el primer bloque ```graphql de `specs/001-esquema-base/spec.md`, lo construye con `buildSchema` y lo compara campo por campo con el esquema del servidor), **CA-4** (campo inexistente → `GRAPHQL_VALIDATION_FAILED`)
- [ ] T008 [P] [US3] En `tests/graphql/esquema.test.ts`: **CA-14** (`productos` y `cambiarEstadoPedido` → `NOT_IMPLEMENTED`, mensaje «Esta operación todavía no está disponible.», sin `stacktrace`)
- [ ] T009 [P] [US5] En `tests/graphql/esquema.test.ts`: **CA-19** (`resetear` borra pedidos, ítems y reseñas; devuelve `true`), **CA-20** (`sembrar` deja 20 productos; dos veces no duplica), **CA-21** (con `NODE_ENV=development` el servidor creado no acepta `resetear` ni `sembrar`: `GRAPHQL_VALIDATION_FAILED`)
- [ ] T010 [P] [US6] En `tests/graphql/esquema.test.ts`: **CA-22** (`yo` con anónimo, cliente, barista y admin → `null`, `CLIENTE`, `BARISTA`, `ADMIN`)
- [ ] T011 [P] [US1] Tests HTTP en `tests/graphql/http.test.ts` (Supertest sobre `app`): **CA-1** (`POST /graphql` JSON con `query Yo` → 200 y `{ data: { yo: null } }`), **CA-3** (mutación por `GET` con cabecera `apollo-require-preflight` → 405 y sin ejecutar)
- [ ] T012 [P] [US2] En `tests/graphql/http.test.ts`: **CA-6** (usuario barista creado con `crearUsuarioDePrueba`, login REST, `yo` con `X-CSRF-Token` → `rol: BARISTA`), **CA-7** (cookie `sid` inventada → `yo: null`)
- [ ] T013 [P] [US4] En `tests/graphql/http.test.ts`: **CA-15** (`text/plain` → 400), **CA-16** (con sesión y sin token → 403), **CA-17** (con sesión y token → 200), **CA-18** (`Origin: http://malicioso.example` → 403)
- [ ] T014 [P] [US7] En `tests/graphql/http.test.ts`: **CA-23** (`GET /api/salud` → 200 y `ok: true`)
- [ ] T015 Correr `npm test` y confirmar que los tests nuevos **fallan** por falta de implementación; commit `test: 001 esquema base (rojo)`

**Checkpoint**: rojo commiteado. Recién ahora se escribe código de producción.

---

## Fase 3: Fundacional (bloquea todas las historias)

- [ ] T016 Crear `codegen.ts` según plan.md, D6 (schema + schema.test, salida `src/graphql/generated/tipos.ts`, `contextType`, `mappers` de `Usuario` a `UsuarioSesion`, `useTypeImports`, `strictScalars`, `ID: string`)
- [ ] T017 Crear `src/graphql/contexto.ts`: tipo `Contexto` y `crearContexto(req)` según `plan.md` (sección *Modelo*, Contexto)
- [ ] T018 Correr `npm run codegen` y versionar `src/graphql/generated/tipos.ts`

---

## Fase 4: US3 · Errores claros sin detalles internos (P1)

- [ ] T019 [P] [US3] Crear `src/graphql/errores.ts` con los constructores por código de `plan.md` (sección *Modelo*, errores esperados) — cubre CA-11
- [ ] T020 [P] [US3] Crear `src/graphql/seguridad.ts` con `formatError` y la lista blanca de plan.md, D4 — cubre CA-11, CA-12, CA-13

## Fase 5: US2 · Usuario de la sesión en cada operación (P1)

- [ ] T021 [US2] Agregar `requiereRol(contexto, ...roles)` en `src/graphql/errores.ts` (plan.md, D5) — cubre CA-8, CA-9, CA-10
- [ ] T022 [P] [US2] Crear `src/graphql/resolvers/Usuario.ts` con el mapeo de `plan.md` (sección *Modelo*, `UsuarioSesion` → `Usuario`)
- [ ] T023 [P] [US2] Crear `src/graphql/resolvers/Query.ts` con `yo` — cubre CA-6, CA-7, CA-22

## Fase 6: US1 · Endpoint único tipado (P1)

- [ ] T024 [US1] Crear `src/graphql/resolvers/pendientes.ts` (plan.md, D8) — cubre CA-14
- [ ] T025 [US1] Crear `src/graphql/resolvers/index.ts` que une Query, Usuario y pendientes (y Test solo en test)
- [ ] T026 [US1] Crear `src/graphql/servidor.ts` con `crearServidorGraphQL()` e `iniciarGraphQL()` (plan.md, D1 a D4) — cubre CA-1, CA-2, CA-3, CA-4
- [ ] T027 [US1] Montar `/graphql` en `src/app.ts` con el middleware diferido después de `verificarCsrf` y antes de `rutaNoEncontrada` (plan.md, D1 y D2) — cubre CA-1, CA-3

## Fase 7: US4 · CSRF (P2)

- [ ] T028 [US4] Verificar que `/graphql` no está en `RUTAS_EXENTAS` de `src/middleware/csrf.ts` y que `csrfPrevention: true` está explícito en `src/graphql/servidor.ts` — cubre CA-15 a CA-18

## Fase 8: US5 · Datos de test (P2)

- [ ] T029 [US5] Crear `src/graphql/resolvers/Test.ts` con `resetear` y `sembrar` (plan.md, D7) e incluirlo solo con `NODE_ENV=test` en `servidor.ts` — cubre CA-19, CA-20, CA-21

## Fase 9: US6 y US7 · Arnés y compatibilidad (P3 / P1)

- [ ] T030 [US6] Confirmar que `tests/graphql/arnes.ts` funciona con el servidor real (CA-22 en verde)
- [ ] T031 [US7] Correr `npm test`, `npm run test:seguridad` y `npm run check:security` sin tocar tests del TP4 — cubre CA-23, CA-24
- [ ] T032 Commit `feat: 001 esquema base (verde)`

---

## Fase 10: Cierre

- [ ] T033 Agregar a `.github/workflows/ci.yml` el paso `npm run codegen && git diff --exit-code src/graphql/generated` — cubre CA-5
- [ ] T034 [P] Correr la verificación manual de `plan.md` contra Docker (curl y navegador)
- [ ] T035 [P] Marcar 001 como hecha en `ROADMAP.md` y registrar en `USO-DE-IA.md` cualquier error del agente detectado
- [ ] T036 `refactor: 001 esquema base` solo si hace falta, con todo en verde

---

## Dependencias

- Fase 1 → Fase 2 → **commit rojo** → Fase 3 → Fases 4 a 9 → **commit verde** → Fase 10.
- US3 (errores) antes que US2 (`requiereRol` vive en `errores.ts`) y que US1 (el servidor usa `formatError`).
- US1 necesita US2 y US3. US4 y US5 dependen de US1. US6 y US7 se verifican al final.

## Paralelismo

- Fase 2: T004 a T014 tocan archivos distintos o secciones independientes → en paralelo.
- Fase 4: T019 y T020 en paralelo. Fase 5: T022 y T023 en paralelo después de T021.

## Estrategia

MVP: US1 + US2 + US3 (endpoint, contexto y errores), porque desbloquean las specs 002–010. US4 a
US7 completan la spec en el mismo PR.

## Cobertura de criterios

| CA | Test | Tarea de implementación |
|---|---|---|
| CA-1 | http.test.ts | T026, T027 |
| CA-2 | esquema.test.ts | T003, T026 |
| CA-3 | http.test.ts | T026, T027 |
| CA-4 | esquema.test.ts | T026 |
| CA-5 | CI (T033) | T016, T018 |
| CA-6, CA-7 | http.test.ts | T023 |
| CA-8, CA-9, CA-10 | errores.test.ts | T021 |
| CA-11, CA-12, CA-13 | seguridad.test.ts | T019, T020 |
| CA-14 | esquema.test.ts | T024 |
| CA-15 a CA-18 | http.test.ts | T027, T028 |
| CA-19, CA-20, CA-21 | esquema.test.ts | T029 |
| CA-22 | esquema.test.ts | T023, T030 |
| CA-23, CA-24 | http.test.ts y baterías existentes | T031 |
