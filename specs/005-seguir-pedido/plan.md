# Plan técnico: 005 — Seguir un pedido

## Enfoque

Exponer la consulta pública de un pedido reutilizando el servicio existente, separando el precio
histórico del precio de catálogo. Los resolvers solo mapean filas; el cálculo del subtotal usa el
precio guardado.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | `ItemPedido`, `Pedido.items`, `Query.pedido` |
| `src/graphql/resolvers/query.ts` | `pedido` con validación y `NOT_FOUND` |
| `src/graphql/resolvers/pedido.ts` | `items`, `creadoEn` |
| `src/graphql/resolvers/item-pedido.ts` | `producto`, `subtotal` |
| `src/services/pedidos.service.ts` | `obtenerConItems` devuelve precio histórico |
| `tests/graphql/pedido-seguir.test.ts` | CA-1 a CA-8 |

## Cambios de esquema o datos

Ninguno. `pedido_items.precio_unitario` ya se guarda en 004.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/pedidos-subtotal.test.ts` | CA-4, CA-5 |
| Integración | `tests/graphql/pedido-seguir.test.ts` | CA-1, CA-2, CA-3, CA-6, CA-7 |
| Seguridad | `tests/graphql/pedido-seguir.test.ts` | CA-8 |

## Riesgos

- Si el resolver de subtotal usa `calcularPrecio()`, el test de precio histórico (CA-5) debe
  fallar. Es la señal de que se está recalculando.
- `pedido(id)` es público: no agregar datos del cliente ni del usuario interno al tipo `Pedido`.
- Un id decimal como `"1.5"` no debe redondearse silenciosamente.

## Orden de commits

1. `spec: 005 seguir pedido`
2. `test: 005 seguir pedido (rojo)`
3. `feat: 005 seguir pedido (verde)`
4. `refactor: 005 seguir pedido` (solo si hace falta)
