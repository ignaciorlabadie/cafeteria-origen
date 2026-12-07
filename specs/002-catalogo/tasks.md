---
description: "Tareas de la spec 002 · Catálogo por GraphQL"
---

# Tareas: 002 · Catálogo por GraphQL

**Entrada**: `specs/002-catalogo/` (spec.md y plan.md)

Orden TDD en dos commits: `test: 002 catalogo (rojo)` (fases 1 y 2) y `feat: 002 catalogo (verde)`
(fase 3 en adelante). Si un test resulta incorrecto, primero se corrige la spec
(`spec: 002 corregir CA-n`).

## Fase 1: Setup (commit rojo)

- [ ] T001 Agregar `tests/graphql/catalogo.test.ts` al script `test` de `package.json`

## Fase 2: Tests en rojo (commit `test: 002 catalogo (rojo)`)

- [ ] T002 [P] [US1] En `tests/graphql/catalogo.test.ts`, con `ejecutar()` del arnés y `prepararBase()`: **CA-1** (20 productos), **CA-2** (EXPRESO → 9, PASTELERIA → 2), **CA-3** (Colombia → 6), **CA-4** (Marte → `[]`)
- [ ] T003 [P] [US1] **CA-5** (`selva` → torta), **CA-6** (`%' OR 1=1 --`, `_` y `%` → `[]` sin errores), **CA-7** (`precioMax` 3000 → solo Muffin; 2500 incluye el Muffin), **CA-8** (FILTRADO + Etiopía → 3)
- [ ] T004 [P] [US1] **CA-9** (desactivar con `UPDATE productos SET activo = false` y reactivar en `afterEach`)
- [ ] T005 [P] [US2] **CA-10** (id del «Espresso Mediano Colombia» → `tamanio: "Mediano"`, `gramosCafe: 27`, `tipo: EXPRESO`), **CA-11** (`99999`, `abc`, `-1` → `null`), **CA-12** (inactivo → `null`), **CA-13** (Muffin → `tamanio` y `gramosCafe` `null`)
- [ ] T006 [P] [US3] **CA-14** (texto de 101 caracteres → `BAD_USER_INPUT` y mensaje exacto), **CA-15** (`precioMax: -1`), **CA-16** (ni `productos` ni `producto` responden `NOT_IMPLEMENTED`)
- [ ] T007 Correr `npm test`, confirmar que los nuevos fallan y commitear

## Fase 3: Implementación (commit `feat: 002 catalogo (verde)`)

- [ ] T008 Agregar el mapper `Producto: '../../tipos#ProductoConPrecio'` en `codegen.ts` y correr `npm run codegen`
- [ ] T009 [P] Crear `src/graphql/validacion.ts` con `validar()` (plan.md, D2)
- [ ] T010 [P] En `src/services/catalogo.service.ts`: `precioMax` en `FiltrosCatalogo` y en `listar()` (D4); `activo = true` en `obtener()` (D5)
- [ ] T011 Crear `src/graphql/resolvers/Producto.ts` (`id`, `tipo` con D3, `tamanio`, `gramosCafe`)
- [ ] T012 En `src/graphql/resolvers/Query.ts`: `productos` (valida con Zod, mapea tipo y origen, llama a `listar`) y `producto`
- [ ] T013 Quitar `productos` y `producto` de `pendientes.ts`; registrar `Producto` en `index.ts`
- [ ] T014 Correr todas las baterías y commitear

## Fase 4: Cierre

- [ ] T015 Actualizar `ROADMAP.md` y anotar en `USO-DE-IA.md` si el agente propuso algo inseguro

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-9 | catalogo.test.ts | T010, T012 |
| CA-10 a CA-13 | catalogo.test.ts | T010, T011, T012 |
| CA-14, CA-15 | catalogo.test.ts | T009, T012 |
| CA-16 | catalogo.test.ts | T013 |
