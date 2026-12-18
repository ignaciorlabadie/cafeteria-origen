---
description: "Tareas de la spec 003 · Precio y origen del producto"
---

# Tareas: 003 · Precio y origen del producto

Orden TDD: `test: 003 precio dominio (rojo)` (fases 1 y 2) y `feat: 003 precio dominio (verde)`.

## Fase 1: Setup (commit rojo)

- [ ] T001 Agregar `tests/graphql/precio.test.ts` al script `test` de `package.json`

## Fase 2: Tests en rojo

- [ ] T002 [P] [US1] En `tests/graphql/precio.test.ts`: **CA-1** (Espresso Mediano Colombia → 7360), **CA-2** (5740, 11140, 6700), **CA-3** (Muffin 2500, torta 4200)
- [ ] T003 [P] [US1] **CA-4** (para cada producto de `productos`, `precio === calcularPrecio(fila)` leyendo la fila con `db.query`), **CA-5** (cambiar `precio_base` con `UPDATE`, reconsultar y restaurar en `finally`)
- [ ] T004 [P] [US1] **CA-6**: agregar el control `DOM-01` a `scripts/check-security.ts` (plan.md, D3). Hoy pasa porque `src/graphql/` no calcula precios: es un control de regresión
- [ ] T005 [P] [US2] **CA-7** (Etiopía → nombre y descripción de `NOTAS_ORIGEN`), **CA-8** (Muffin → `variedad: null`)
- [ ] T006 Correr `npm test`, confirmar que fallan (los campos `precio` y `variedad` no tienen resolver) y commitear

## Fase 3: Implementación (commit verde)

- [ ] T007 En `src/graphql/resolvers/Producto.ts`: `precio` (D1) y `variedad` (D2)
- [ ] T008 Correr `npm test`, `npm run check:security` (38/38) y commitear

## Cobertura

| CA | Test | Tarea |
|---|---|---|
| CA-1 a CA-5 | precio.test.ts | T007 |
| CA-6 | check:security (DOM-01) | T004 |
| CA-7, CA-8 | precio.test.ts | T007 |
