---
description: "Tareas de la spec 005 · Seguir un pedido"
---

# Tareas: 005 · Seguir un pedido

Orden TDD: `test: 005 seguir pedido (rojo)` y `feat: 005 seguir pedido (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguir-pedido.test.ts` al script `test`
- [ ] T002 [P] [US1] **CA-1** (crear con `crearPedido` en la mesa 5 y comparar con `pedido(id)` como anónimo), **CA-2** (`UPDATE pedidos SET estado = 'EN_PREPARACION'`), **CA-3** (insertar con SQL una fila estilo REST: `estado = 'abierto'`, `mesa = '4'`, sin `mesa_id`)
- [ ] T003 [P] [US1] **CA-4** (`99999`, `abc`, `0` → `null`), **CA-5** (no `NOT_IMPLEMENTED`)
- [ ] T004 [P] [US2] **CA-6** (introspección en test del tipo `Pedido`: los campos son exactamente `id mesa estado items total creadoEn`), **CA-7** (anónimo pide `mesa { pedidos { id } }` → `UNAUTHENTICATED`; `test.todo` si la 006 no está mergeada, plan.md D3)
- [ ] T005 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T006 `pedidos.service.obtenerFila()`: id inválido → `null` (D1)
- [ ] T007 `Query.ts`: `pedido: (_p, { id }) => obtenerFila(id)`; quitar `pedido` de `pendientes.ts`
- [ ] T008 Correr todas las baterías y commitear

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-3 | seguir-pedido.test.ts | T007 |
| CA-4 | seguir-pedido.test.ts | T006 |
| CA-5 | seguir-pedido.test.ts | T007 |
| CA-6 | seguir-pedido.test.ts | — (contrato de la 001) |
| CA-7 | seguir-pedido.test.ts | spec 006 |
