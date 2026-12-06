# Plan técnico: 016 — Autorización por campo

## Enfoque

Centralizar la autorización en un helper y aplicarlo en cada resolver sensible, incluidos los
campos de relación. La matriz de roles se prueba con cinco contextos (anónimo, CLIENTE, MOZO, BARISTA y ADMIN).

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/seguridad.ts` | Auditoría de `exigirRol`/`exigirSesion` (creados en 001) |
| `src/graphql/resolvers/mesa.ts` | Rol en `Mesa.pedidos` |
| `src/graphql/resolvers/query.ts` | Rol en listas y admin |
| `src/graphql/resolvers/mutation.ts` | Rol en mutaciones |
| `scripts/check-security.ts` | GQL-06 |
| `tests/seguridad-graphql/autorizacion.test.ts` | CA-1 a CA-8 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/autorizacion.test.ts` | CA-4, CA-5 |
| Integración | `tests/seguridad-graphql/autorizacion.test.ts` | CA-1, CA-2, CA-3, CA-6, CA-7 |
| Estático | `scripts/check-security.ts` | CA-8 |

La matriz se prueba parametrizada: un arreglo de `{ operacion, contexto, esperado }`.

## Riesgos

- Probar solo la raíz `pedido` no detecta la falla 30; el test debe pedir `mesa { pedidos }`.
- Un helper que lee el rol de la entrada del cliente es inseguro; siempre del contexto.
- `FORBIDDEN` vs `UNAUTHENTICATED` debe ser consistente con la tabla del README.

## Orden de commits

1. `spec: 016 autorizacion campo`
2. `test: 016 autorizacion campo (rojo)`
3. `feat: 016 autorizacion campo (verde)`
4. `refactor: 016 autorizacion campo` (opcional)
