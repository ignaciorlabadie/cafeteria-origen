# Plan técnico: 002 — Catálogo con filtros

## Enfoque

Reutilizar `catalogo.service.ts` y agregar un adaptador de filtros GraphQL. El resolver solo
valida, delega y mapea. El precio sigue saliendo de `calcularPrecio()`.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | `TipoProducto`, `Variedad`, `Producto`, `FiltroProductos`, `Query.productos/producto` |
| `src/graphql/resolvers/producto.ts` | `variedad` y `precio` |
| `src/graphql/resolvers/query.ts` | `productos` y `producto` |
| `src/services/catalogo.service.ts` | Filtros `origen`, `texto`, `precioMax`; mantener alias REST |
| `tests/graphql/catalogo.test.ts` | CA-1 a CA-10 |
| `tests/graphql/catalogo-seguridad.test.ts` | CA-8 (SQLi) |

## Cambios de esquema o datos

No hay migración. Se usan los 20 productos de `inicializarBase()`.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/catalogo-filtros.test.ts` | CA-3, CA-4, CA-5, CA-9 |
| Integración | `tests/graphql/catalogo.test.ts` | CA-1, CA-2, CA-6, CA-7, CA-10 |
| Seguridad | `tests/graphql/catalogo-seguridad.test.ts` | CA-8 |
| E2E | — | Se cubre en 019 |

## Riesgos

- El mapeo `tipo` GraphQL (`EXPRESO`) a la base (`espresso`) debe ser explícito y testeado.
- `precioMax` no debe implementarse con una fórmula SQL duplicada.
- El orden de `variedad NULLS FIRST` debe conservarse para que el menú sea estable.

## Orden de commits

1. `spec: 002 catalogo`
2. `test: 002 catalogo (rojo)`
3. `feat: 002 catalogo (verde)`
4. `refactor: 002 catalogo` (solo si hace falta)
