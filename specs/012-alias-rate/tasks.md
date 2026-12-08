---
description: "Tareas de la spec 012 · Límite de alias y rate limit por intento (falla 26)"
---

# Tareas: 012 · Límite de alias y rate limit por intento

Orden TDD: `test: 012 alias (rojo)` y `feat: 012 alias (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-alias.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] **CA-1** (`query Once` → código y mensaje exactos, sin `data`), **CA-2** (11 alias de `login`, contador de SQL en 0), **CA-3** (fragmento usado dos veces, 12 alias)
- [ ] T003 [P] [US1] **CA-4** (6 × 11 alias de `login` incorrectos y después un login correcto entra), **CA-5** (1000 alias en < 1 s)
- [ ] T004 [P] [US2] **CA-6** (`query Diez` sin errores de validación), **CA-7** (20 campos sin alias), **CA-8** (servidor con `entorno: 'production'`, mismo mensaje)
- [ ] T005 [P] [US3] **CA-9** (5 × 10 alias incorrectos y el 6.º login correcto responde `TOO_MANY_REQUESTS`)
- [ ] T006 [P] Controles `GQL-09` y `GQL-10` en `scripts/check-security.ts` (D6)
- [ ] T007 Correr `npm run test:seguridad` y `check:security`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T008 `seguridad.ts`: `ALIAS_MAXIMO`, `limiteDeAlias()` (D1, D2), `reglasDeValidacion` (D4) y la entrada de `TRADUCCIONES` (D3)
- [ ] T009 Correr todas las baterías y commitear

## Fase 3: Cierre

- [ ] T010 `SEGURIDAD-GRAPHQL.md`: falla 26

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-5 | seguridad-alias.test.ts | T008 |
| CA-6 a CA-8 | seguridad-alias.test.ts | T008 |
| CA-9 | seguridad-alias.test.ts | spec 008 (ya implementada) |
