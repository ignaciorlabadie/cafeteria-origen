# Plan de implementación: 005 · Seguir un pedido

**Rama**: `feature/005-seguir-pedido` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Resolver `pedido(id)` en `Query.ts` con `pedidos.service.obtenerFila()` de la 004. Es la spec más
chica de la Fase 2: un resolver, una validación de id y sus tests.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| IV · Dominio | sin lógica nueva; reusa `obtenerFila()` y `estadoPublico()` |
| III · Seguridad | `Pedido` sin datos personales; `Mesa.pedidos` protegido (006) |

## Estructura

```text
src/services/pedidos.service.ts     # CAMBIA: obtenerFila() devuelve null para ids no válidos
src/graphql/resolvers/Query.ts      # CAMBIA: pedido
src/graphql/resolvers/pendientes.ts # CAMBIA: se quita pedido
tests/graphql/seguir-pedido.test.ts # NUEVO: CA-1 a CA-7
```

## Decisiones

**D1 · Id inválido.** `obtenerFila(id)` convierte con `Number(id)` y devuelve `null` si no es un
entero positivo seguro, antes de consultar (igual que `catalogo.service.obtener`). Así un `"abc"`
no llega a PostgreSQL como error de tipo (que terminaría en `INTERNAL_SERVER_ERROR`).

**D2 · Sin `NOT_FOUND`.** El contrato es `Pedido` nullable: una lectura por id inexistente devuelve
`null`. `NOT_FOUND` se reserva para mutaciones sobre un recurso inexistente (006, 009).

**D3 · CA-7.** El test se escribe en esta spec, pero depende de `Mesa.pedidos` (006). Si la 006 no
está mergeada al implementar la 005, el test se marca con `test.todo` con un comentario que apunta a
la 006, y la 006 lo activa en su commit rojo. No se modifica para que pase.

## Riesgos

- Orden de merge con la 006 (D3).

## Verificación

`npm test` y, a mano, `query Seguir($id: ID!) { pedido(id: $id) { estado total } }` sin cookies.
