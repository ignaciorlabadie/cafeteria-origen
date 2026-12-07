---
description: "Tareas de la spec 010 · Sin N+1 con DataLoader"
---

# Tareas: 010 · Sin N+1 con DataLoader

Orden TDD: `test: 010 dataloader (rojo)` y `feat: 010 dataloader (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/dataloader.test.ts` al script `test`
- [ ] T002 [P] [US1] **CA-1** (20 pedidos con `crearPedido` en mesas 1 a 10, `reiniciarContador()`, operación como barista → `consultasEjecutadas() <= 3`), **CA-2** (misma cuenta con 2 y con 20 pedidos)
- [ ] T003 [P] [US1] **CA-3** (`mesa { pedidos(estado: PENDIENTE) }` en 20 pedidos de 5 mesas → ≤ 2 consultas), **CA-4** (comparar con un resultado esperado armado con SQL directo)
- [ ] T004 [P] [US2] **CA-5** (dos `ejecutar()` con un `UPDATE` de `precio_base` en el medio), **CA-6** (`crearContexto` dos veces con un `req` simulado → `loaders` distintos)
- [ ] T005 [P] [US3] **CA-7** (`crearLoaders().productoPorId.loadMany([id1, 99999, id2])` → `[p1, null, p2]`)
- [ ] T006 Correr `npm test`; confirmar que CA-1 a CA-3 fallan **por la cantidad de consultas** (no por errores) y commitear

## Fase 2: Implementación (commit verde)

- [ ] T007 [P] Servicios: `productosPorIds()` (D1), `itemsDePedidos()` (D2), `pedidosDeMesas()` (D3)
- [ ] T008 `src/tipos.ts`: `ItemFila` con `producto_id` (D4); `codegen.ts` si cambia el mapper; `npm run codegen`
- [ ] T009 `src/graphql/loaders.ts` (Modelo) y `contexto.ts` (D5); `arnes.ts` con `crearLoaders()`
- [ ] T010 Resolvers `Pedido.items`, `ItemPedido.producto`, `Mesa.pedidos` con loaders
- [ ] T011 Correr todas las baterías (las de 004 a 006 siguen en verde) y commitear

## Fase 3: Cierre

- [ ] T012 `REST-VS-GRAPHQL.md`: consultas SQL de la cola con 20 pedidos, sin y con loaders

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1, CA-2, CA-4 | dataloader.test.ts | T007 a T010 |
| CA-3 | dataloader.test.ts | T007, T010 |
| CA-5, CA-6 | dataloader.test.ts | T009 |
| CA-7 | dataloader.test.ts | T007, T009 |
