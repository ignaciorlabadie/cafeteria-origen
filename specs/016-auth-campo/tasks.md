---
description: "Tareas de la spec 016 · Autorización por campo (falla 30)"
---

# Tareas: 016 · Autorización por campo (falla 30)

Orden TDD: `test: 016 auth campo (rojo)` y `feat: 016 auth campo (verde)`. Se ejecuta **después de la
006**.

## Fase 1: Setup y tests en rojo

- [ ] T001 Agregar `tests/graphql/seguridad-auth-campo.test.ts` al script `test:seguridad`
- [ ] T002 [P] [US1] **CA-1** (anónimo `pedido { mesa { pedidos } }` → `UNAUTHENTICATED`, `mesa: null`, `estado` presente), **CA-2** (cliente → `FORBIDDEN`)
- [ ] T003 [P] [US1] **CA-3** (barista, mozo y admin ven la cola de la mesa; mismos ids que `pedidos(mesaId)`), **CA-4** (raíz `pedidos`: anónimo `UNAUTHENTICATED`, cliente `FORBIDDEN`)
- [ ] T004 [P] [US1] **CA-5** (con filtro `estado` el resultado es el mismo error), **CA-6** (`cambiarEstadoPedido`: anónimo `UNAUTHENTICATED`, cliente y mozo `FORBIDDEN`), **CA-8** (ningún id ajeno en `data` ni en `errors`)
- [ ] T005 [P] **CA-7**: control `GQL-09` en `scripts/check-security.ts` (plan.md, D3); en `dev` sin 006 falla
- [ ] T006 Correr `npm run test:seguridad` y `npm run check:security`, confirmar el rojo y commitear

## Fase 2: Implementación (commit verde)

- [ ] T007 Rebase/merge de la 006 en la rama (aporta `Mesa.pedidos` con `requiereRol`); verificar que el guard corre antes de la lista
- [ ] T008 Verificar que `GQL-09` pasa con el `Mesa.ts` de la 006 (si el guard no está, no mergear)
- [ ] T009 Correr todas las baterías y commitear

## Fase 3: Cierre

- [ ] T010 `SEGURIDAD-GRAPHQL.md`: falla 30 (qué es, cómo se observó, corrección, test y reflexión); actualizar `ROADMAP.md`; entrada en `USO-DE-IA.md` si corresponde

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1, CA-2, CA-8 | seguridad-auth-campo.test.ts | T002, T004 |
| CA-3, CA-4, CA-5, CA-6 | seguridad-auth-campo.test.ts | T003, T004 |
| CA-7 | check:security (`GQL-09`) | T005 |