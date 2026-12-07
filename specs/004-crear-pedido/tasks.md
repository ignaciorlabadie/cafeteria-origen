---
description: "Tareas de la spec 004 · Crear pedido"
---

# Tareas: 004 · Crear pedido

Orden TDD: `test: 004 crear pedido (rojo)` (fases 1 y 2) y `feat: 004 crear pedido (verde)`.

## Fase 1: Setup (commit rojo)

- [ ] T001 Agregar `tests/graphql/crear-pedido.test.ts` al script `test` de `package.json`

## Fase 2: Tests en rojo

- [ ] T002 [P] [US1] En `tests/graphql/crear-pedido.test.ts` (arnés, perfil anónimo): **CA-1** (total 13980, `PENDIENTE`, mesa 3, 2 ítems), **CA-2** (subtotales 11480 y 2500, `producto.precio`), **CA-3** (sin `mesaId` → `mesa: null`), **CA-4** (`creadoEn` ISO a menos de 1 minuto)
- [ ] T003 [P] [US1] **CA-5** (filas en `pedidos` con `mesa_id` y `estado = 'PENDIENTE'`, y en `pedido_items` con `precio_unitario`), **CA-6** (en `tests/graphql/http.test.ts` o en un archivo nuevo de integración: barista con sesión y token crea el pedido)
- [ ] T004 [P] [US2] **CA-7** (0 y 21 ítems), **CA-8** (cantidad 0, 21, -1), **CA-9** (producto 99999, inactivo y `"abc"`), **CA-10** (mesa 999), **CA-11** (producto repetido): código y mensaje exactos
- [ ] T005 [P] [US2] **CA-12** (contar filas antes y después de cada caso rechazado), **CA-13** (input con `total: 1` → error de validación de GraphQL), **CA-14** (no `NOT_IMPLEMENTED`)
- [ ] T006 [P] [US3] **CA-15** (`SELECT numero FROM mesas` → 1..10; dos `prepararBase()` no duplican)
- [ ] T007 Correr `npm test`, confirmar el rojo y que `pedidos.test.ts` sigue en verde, y commitear

## Fase 3: Base y dominio (commit verde)

- [ ] T008 `docker/initdb/01-esquema.sql`: tabla `mesas`, `pedidos.mesa_id`, índice (plan.md, Modelo)
- [ ] T009 `src/inicializar.ts`: mesas 1..10 (D6)
- [ ] T010 `src/tipos.ts`: `Mesa`, `PedidoFila`, `ItemFila`
- [ ] T011 `src/services/pedidos.service.ts`: `registrar()` (D1, D2), `obtenerFila()`, `itemsDe()` (D4) y `estadoPublico()` (D3)

## Fase 4: GraphQL

- [ ] T012 `codegen.ts`: mappers `Pedido`, `ItemPedido`, `Mesa`; correr `npm run codegen`
- [ ] T013 [P] `resolvers/Pedido.ts`, `ItemPedido.ts` (D5), `Mesa.ts` (`id`, `numero`)
- [ ] T014 `resolvers/Mutation.ts`: `crearPedido` con Zod → `registrar()` → `obtenerFila()`; `ErrorValidacion` → `entradaInvalida`
- [ ] T015 Quitar `crearPedido` de `pendientes.ts` y registrar los tipos en `index.ts`
- [ ] T016 Correr todas las baterías (también `tests/pedidos.test.ts` y `tests/reportes.test.ts`, CA-16) y commitear

## Fase 5: Cierre

- [ ] T017 README: avisar que hace falta `docker compose down -v`; probar en Docker; actualizar `ROADMAP.md`

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-5 | crear-pedido.test.ts | T011, T013, T014 |
| CA-6 | integración HTTP | T014 |
| CA-7 a CA-13 | crear-pedido.test.ts | T011, T014 |
| CA-14 | crear-pedido.test.ts | T015 |
| CA-15 | crear-pedido.test.ts | T008, T009 |
| CA-16 | baterías del TP4 | T011 |
