# Plan de implementación: 006 · Cola de la barra y estados del pedido

**Rama**: `feature/006-cola-transiciones` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Agregar una máquina de estados pura en `src/services/estados.ts`, funciones de listado y de cambio
de estado atómico en `pedidos.service`, y los resolvers `pedidos`, `cambiarEstadoPedido` y
`Mesa.pedidos`, todos con `requiereRol`.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | `requiereRol` en cada resolver y en `Mesa.pedidos`; `UPDATE` condicionado |
| IV · Dominio | transiciones en `services/estados.ts`, probadas unitariamente |
| VI · Pirámide | unitario (25 pares) + resolvers (arnés) |

## Estructura

```text
src/services/estados.ts              # NUEVO: TRANSICIONES, puedeTransicionar(), internos(estado)
src/services/pedidos.service.ts      # CAMBIA: listarFilas(), cambiarEstadoValidado()
src/graphql/resolvers/
├── Query.ts                         # CAMBIA: pedidos
├── Mutation.ts                      # CAMBIA: cambiarEstadoPedido
├── Mesa.ts                          # CAMBIA: pedidos(estado)
└── pendientes.ts                    # CAMBIA: se quitan pedidos y cambiarEstadoPedido
tests/unit/estados.test.ts           # NUEVO: CA-14
tests/graphql/cola.test.ts           # NUEVO: CA-1 a CA-13, CA-15 a CA-17
```

## Decisiones

**D1 · Máquina de estados.**

```ts
export const TRANSICIONES: Record<EstadoPedido, readonly EstadoPedido[]> = {
  PENDIENTE: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO'],
  LISTO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};
export function puedeTransicionar(desde: EstadoPedido, hacia: EstadoPedido): boolean;
/** Valores que puede tener la columna para un estado del enum (incluye los del REST). */
export function internos(estado: EstadoPedido): string[]; // PENDIENTE → ['PENDIENTE', 'abierto']
```

`EstadoPedido` se define en `src/tipos.ts` como unión de texto (no se importa de los tipos
generados: el dominio no depende de GraphQL).

**D2 · Cambio atómico.** `cambiarEstadoValidado(id, hacia)`:

1. Si el id no es válido → `null`.
2. Los estados de origen permitidos son los que tienen a `hacia` en `TRANSICIONES`. Se calculan sus
   valores internos con `internos()`.
3. `UPDATE pedidos SET estado = $1 WHERE id = $2 AND estado = ANY($3::text[]) RETURNING id`.
4. Si actualizó → devuelve la fila. Si no → relee el pedido: si no existe, `null` (el resolver lanza
   `noEncontrado('Pedido no encontrado.')`); si existe, lanza
   `ErrorValidacion('No se puede pasar un pedido de X a Y.')` con el estado público actual.

**D3 · Listado.** `listarFilas({ mesaId, estado })` arma condiciones con `$n` (`mesa_id = $n`,
`estado = ANY($n::text[])`), `LEFT JOIN mesas` y `ORDER BY creado_en, id`. `Mesa.pedidos` la llama
con el `id` de la mesa padre.

**D4 · Roles.** `pedidos` y `Mesa.pedidos`: `requiereRol(ctx, 'barista', 'mozo', 'admin')`.
`cambiarEstadoPedido`: `requiereRol(ctx, 'barista', 'admin')`. El control va **antes** de validar
argumentos, para no revelar nada a quien no tiene permiso.

**D5 · CA-13 en tests.** `Promise.all` de dos `ejecutar()` sobre el mismo pedido. PGlite ejecuta las
sentencias de a una, pero el `UPDATE` condicionado garantiza el resultado también en PostgreSQL.

## Riesgos

- **CA-16 y nulabilidad**: `Mesa.pedidos` es no nulo, así que el error se propaga hasta `Pedido.mesa`
  (nullable), que queda `null`. Es el comportamiento esperado de GraphQL y el test lo verifica.

## Verificación

`npm test`; a mano, login de barista y `mutation Avanzar { cambiarEstadoPedido(id: "1", estado:
EN_PREPARACION) { estado } }` con `X-CSRF-Token`.
