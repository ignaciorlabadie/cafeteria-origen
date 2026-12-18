---
description: "Tareas de la spec 009 · Administración"
---

# Tareas: 009 · Administración

Orden TDD: `test: 009 administracion (rojo)` y `feat: 009 administracion (verde)`.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/administracion.test.ts` al script `test`
- [ ] T002 [P] [US1] **CA-1** (las 4 operaciones como anónimo), **CA-2** (como cliente, barista y mozo; verificar que el rol no cambió y que el ejecutor no se llamó)
- [ ] T003 [P] [US2] **CA-3** (lista ordenada, rol en mayúsculas, sin `password` ni `$2` en el JSON), **CA-4** (cliente → BARISTA y `'barista'` en la base), **CA-5** (admin del arnés, id 103: crear la fila con ese id o usar el admin real del seed), **CA-6** (`99999`, `abc`)
- [ ] T004 [P] [US2] **CA-7** por HTTP: dos agentes; el afectado inicia sesión, el admin le cambia el rol y la siguiente consulta `yo` del afectado es `null`
- [ ] T005 [P] [US3] **CA-8** (`resetear` y pedidos insertados con `INSERT` parametrizados en `pedidos` y `pedido_items`, con el `precio_unitario` que da `calcularPrecio()`; así la 009 no depende de la 004), **CA-9** (cancelar uno con `UPDATE`), **CA-10** (fechar pedidos con `UPDATE pedidos SET creado_en = …`), **CA-11**, **CA-12**, **CA-13**
- [ ] T006 [P] [US4] Tests del servicio de conexión con ejecutor falso: **CA-14** (`ping` con `['-c', '3', '127.0.0.1']`; código 0 → `true`, 1 → `false`), **CA-15** (3 hosts maliciosos → error y 0 llamadas), **CA-16** (ejecutor que devuelve `null` por tiempo → `false`); por GraphQL, CA-15 con perfil admin
- [ ] T007 [P] **CA-17**
- [ ] T008 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T009 [P] `sesion.ts`: `cerrarSesionesDe()`; `usuarios.service.ts`: `cambiarRol()` (D2)
- [ ] T010 [P] `reportes.service.ts`: `porOrigen()` (D3)
- [ ] T011 [P] `conexion.service.ts` (D4) y `admin.routes.ts` usando `HOSTS_PERMITIDOS` del servicio
- [ ] T012 `Query.ts`: `usuarios` (D1), `reportePorOrigen` (Zod, D3); `Mutation.ts`: `cambiarRol`, `probarConexion`; todos con `requiereRol(ctx, 'admin')`
- [ ] T013 Quitar las 4 operaciones de `pendientes.ts` (D5)
- [ ] T014 Correr todas las baterías y commitear

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1, CA-2 | administracion.test.ts | T012 |
| CA-3 a CA-6 | administracion.test.ts | T009, T012 |
| CA-7 | administracion.test.ts (HTTP) | T009, T012 |
| CA-8 a CA-13 | administracion.test.ts | T010, T012 |
| CA-14 a CA-16 | administracion.test.ts | T011, T012 |
| CA-17 | administracion.test.ts | T013 |
