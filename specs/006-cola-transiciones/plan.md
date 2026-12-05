# Plan técnico: 006 — Cola de la barra y transiciones de estado

## Enfoque

Una máquina de estados explícita en el servicio, autorización en cada campo sensible y una
actualización condicional en SQL para que dos cambios simultáneos no pisen el estado. Los
resolvers solo validan y delegan.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | `pedidos`, `Mesa.pedidos`, `cambiarEstadoPedido` |
| `src/graphql/resolvers/query.ts` | `pedidos` con `exigirRol` |
| `src/graphql/resolvers/mesa.ts` | `pedidos` con `exigirRol` y `pedidosPorMesa` |
| `src/graphql/resolvers/mutation.ts` | `cambiarEstadoPedido` |
| `src/graphql/seguridad.ts` | `exigirRol` reutilizable (se amplía en 016) |
| `src/services/pedidos.service.ts` | `TRANSICIONES`, `cambiarEstado`, `listar` con filtros |
| `tests/pedidos-transiciones.test.ts` | Unitarios de la máquina de estados |
| `tests/graphql/pedidos-cola.test.ts` | Integración y matriz de roles |

## Cambios de esquema o datos

El `CHECK` de estados se agrega en 004. Esta spec no migra datos, pero prueba el backfill de
`abierto → PENDIENTE`.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/pedidos-transiciones.test.ts` | CA-4, CA-5, CA-9 |
| Resolvers | `tests/graphql/pedidos-cola.test.ts` | CA-1, CA-2, CA-3, CA-6, CA-7 |
| Integración | `tests/graphql/pedidos-cola.test.ts` | CA-2, CA-3, CA-8, CA-10 |
| Seguridad | `tests/graphql/pedidos-cola.test.ts` | CA-1, CA-3 |

La concurrencia (CA-8) se prueba con dos `cambiarEstado` en paralelo sobre el mismo id y se
verifica que una devuelva error y la fila quede en `EN_PREPARACION`.

## Riesgos

- `Mesa.pedidos` sin control de rol reabre la falla 30.
- Un `UPDATE` sin `AND estado = $3` permite lost update.
- Mapear el enum GraphQL al texto de la base requiere una tabla explícita, no `toLowerCase()`.
- PGlite serializa las transacciones; el test de concurrencia debe seguir siendo válido allí.

## Orden de commits

1. `spec: 006 cola transiciones`
2. `test: 006 cola transiciones (rojo)`
3. `feat: 006 cola transiciones (verde)`
4. `refactor: 006 cola transiciones` (solo si hace falta)
