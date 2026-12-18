---
description: "Tareas de la spec 006 · Cola de la barra y estados del pedido"
---

# Tareas: 006 · Cola de la barra y estados del pedido

Orden TDD: `test: 006 cola transiciones (rojo)` y `feat: 006 cola transiciones (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/unit/estados.test.ts` y `tests/graphql/cola.test.ts` al script `test`, y el perfil `mozo` (id 104, `mozo_prueba`) a `USUARIOS_DE_PRUEBA` y al tipo `Perfil` de `tests/graphql/arnes.ts` (el arnés de la 001 no lo tenía; agregar un perfil no cambia ninguna aserción existente)
- [ ] T002 [P] [US3] `tests/unit/estados.test.ts`: **CA-14** (recorrer los 25 pares; solo 4 válidos)
- [ ] T003 [P] [US1] `tests/graphql/cola.test.ts` (crear pedidos con `crearPedido` y `resetear` en `beforeEach`): **CA-1** (orden), **CA-2** (mesa y mesa + estado), **CA-3** (sin filtros), **CA-4** (filas `'abierto'` y `'preparando'` insertadas con SQL), **CA-5** (mesa 999), **CA-6** (anónimo y cliente)
- [ ] T004 [P] [US2] **CA-7** (recorrido completo como barista), **CA-8** (admin cancela), **CA-9** (cancelar desde los 3 estados avanzados), **CA-10** (retroceder, saltear, repetir, salir de terminal), **CA-11** (`99999`, `abc`), **CA-12** (mozo, anónimo, cliente)
- [ ] T005 [P] [US2] **CA-13** (dos `cambiarEstadoPedido` en `Promise.all`: uno ok y uno `BAD_USER_INPUT`)
- [ ] T006 [P] [US4] **CA-15** (barista, mozo y admin ven `mesa.pedidos`), **CA-16** (anónimo y cliente: error en el campo, `mesa: null`, `estado` presente), **CA-17**; activar el CA-7 de la 005 si quedó como `test.todo`
- [ ] T007 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T008 `src/tipos.ts`: `EstadoPedido`; `src/services/estados.ts` (D1)
- [ ] T009 `pedidos.service.ts`: `listarFilas()` (D3) y `cambiarEstadoValidado()` (D2)
- [ ] T010 [P] `Query.ts`: `pedidos` (D4); `Mutation.ts`: `cambiarEstadoPedido` (D4, errores de D2)
- [ ] T011 [P] `Mesa.ts`: `pedidos(estado)` con `requiereRol` (D4)
- [ ] T012 Quitar `pedidos` y `cambiarEstadoPedido` de `pendientes.ts`
- [ ] T013 Correr todas las baterías y commitear

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-6 | cola.test.ts | T009, T010 |
| CA-7 a CA-13 | cola.test.ts | T008, T009, T010 |
| CA-14 | estados.test.ts | T008 |
| CA-15, CA-16 | cola.test.ts | T011 |
| CA-17 | cola.test.ts | T012 |
