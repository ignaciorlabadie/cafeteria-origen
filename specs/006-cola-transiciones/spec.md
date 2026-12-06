# Especificación: 006 — Cola de la barra y transiciones de estado

**Rama**: `feature/006-cola-transiciones`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 6 — Cola de la barra
**Depende de**: 004 (pedidos y estados), 005 (detalle del pedido)

## 1. Contexto

El personal de barra necesita ver los pedidos en cola y avanzarlos de estado. Las consultas
`pedidos(estado)` y `Mesa.pedidos(estado)` están reservadas a BARISTA, MOZO y ADMIN; la mutación
`cambiarEstadoPedido`, a BARISTA y ADMIN (así lo marca el SDL de referencia del PDF). Solo se
permiten transiciones válidas:

```text
PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO
CANCELADO únicamente desde PENDIENTE
```

Cualquier otra transición (incluido pasar al mismo estado) devuelve `BAD_USER_INPUT`.

## 2. Criterios de aceptación

### CA-1 — Acceso del personal

- **Dado** el servidor con sesión anónima.
- **Cuando** se consulta `pedidos` o se ejecuta `cambiarEstadoPedido`.
- **Entonces** devuelve `UNAUTHENTICATED`.
- **Y** con sesión de `cliente` devuelve `FORBIDDEN` en ambas operaciones.
- **Y** `pedidos` funciona con BARISTA, MOZO o ADMIN.
- **Y** `cambiarEstadoPedido` funciona con BARISTA o ADMIN, y con MOZO devuelve `FORBIDDEN`.

### CA-2 — Filtro por estado y mesa

- **Dado** pedidos en distintos estados y mesas.
- **Cuando** se consulta `pedidos(estado: PENDIENTE)` o `pedidos(mesaId: 4)`.
- **Entonces** devuelve solo los que coinciden, con `items`, `total`, `mesa` y `creadoEn`.
- **Y** sin filtro devuelve todos los pedidos.
- **Y** el orden es determinista (más antiguos primero) para que la cola sea estable.

### CA-3 — Mesa.pedidos

- **Dado** una mesa con pedidos.
- **Cuando** un BARISTA consulta `mesa { pedidos(estado: LISTO) { id } }`.
- **Entonces** devuelve los pedidos de esa mesa en ese estado.
- **Y** `mesa { pedidos }` sin filtro devuelve todos los de la mesa.

### CA-4 — Transiciones válidas

- **Dado** un pedido en cada estado.
- **Cuando** se aplica la transición permitida.
- **Entonces** el pedido queda en el nuevo estado y se devuelve actualizado.
- **Y** `PENDIENTE → CANCELADO` se permite.
- **Y** el total y los ítems no cambian.

### CA-5 — Transiciones inválidas

- **Dado** un pedido en `LISTO`.
- **Cuando** se intenta `cambiarEstadoPedido(id, PENDIENTE)` o al mismo estado `LISTO`.
- **Entonces** devuelve `BAD_USER_INPUT` con el mensaje de transición inválida y no modifica la
  fila.
- **Y** `EN_PREPARACION → CANCELADO`, `LISTO → CANCELADO`, `ENTREGADO → *` y `CANCELADO → *` se
  rechazan.

### CA-6 — Pedido inexistente

- **Dado** un id que no existe.
- **Cuando** se ejecuta `cambiarEstadoPedido`.
- **Entonces** devuelve `NOT_FOUND`.

### CA-7 — Estado inválido en el enum

- **Dado** un `estado` fuera de `EstadoPedido`.
- **Cuando** se envía la mutación.
- **Entonces** GraphQL devuelve `BAD_USER_INPUT` y no ejecuta el resolver.

### CA-8 — Concurrencia

- **Dado** un pedido en `PENDIENTE` y dos llamadas a `pedidos.cambiarEstado` que leyeron el
  pedido en `PENDIENTE` (una a `EN_PREPARACION` y otra a `CANCELADO`).
- **Cuando** se aplican una después de la otra con el estado leído como condición.
- **Entonces** solo la primera se aplica; la segunda encuentra `rowCount = 0` en el `UPDATE`
  condicional y devuelve `BAD_USER_INPUT`.
- **Y** no se pierde ninguna actualización (sin lost update).
- **Nota:** PGlite usa una única conexión y no permite concurrencia real en el test; lo que se
  verifica es la actualización condicional (`WHERE id = $2 AND estado = $3`), que es lo que evita la
  carrera en PostgreSQL.

### CA-9 — Cancelar no borra

- **Dado** un pedido cancelado.
- **Cuando** se consulta.
- **Entonces** el pedido, sus ítems y su total siguen existiendo con `estado: CANCELADO`.

### CA-10 — Estados legacy

- **Dado** un pedido con el estado `abierto` del TP4.
- **Cuando** se aplica la migración.
- **Entonces** queda en `PENDIENTE` y puede seguir la cola normal.

## 3. Contrato SDL

```graphql
type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido): [Pedido!]!
}

type Query {
  pedidos(mesaId: Int, estado: EstadoPedido): [Pedido!]!
}

type Mutation {
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | `Necesitás iniciar sesión.` |
| Rol cliente | `FORBIDDEN` | `No tenés permiso para esta operación.` |
| Transición inválida o al mismo estado | `BAD_USER_INPUT` | `La transición de estado no es válida.` |
| Pedido inexistente | `NOT_FOUND` | `El pedido solicitado no existe.` |
| Estado fuera del enum | `BAD_USER_INPUT` | Error de validación de GraphQL |
| Id inválido | `BAD_USER_INPUT` | `El id del pedido no es válido.` |

## 5. Diseño

### Resolvers

- `Query.pedidos`: exige rol con el helper de 001
  `exigirRol(contexto, 'BARISTA', 'MOZO', 'ADMIN')`, valida filtros y delega en `pedidos.listar`.
- `Mesa.pedidos`: aplica el mismo control **en el campo**, no solo en la raíz; usa el loader
  `pedidosPorMesa` (010).
- `Mutation.cambiarEstadoPedido`: `exigirRol(contexto, 'BARISTA', 'ADMIN')`, valida id y estado con
  Zod, llama a `pedidos.cambiarEstado` y lanza `ErrorValidacion` si la transición no está
  permitida. El rol se controla **antes** de buscar el pedido, para que un rol sin permiso reciba
  `FORBIDDEN` exista o no el id (016 CA-5).

### Servicios

- `TRANSICIONES: Record<EstadoPedido, EstadoPedido[]>` con:
  - `PENDIENTE: ['EN_PREPARACION', 'CANCELADO']`
  - `EN_PREPARACION: ['LISTO']`
  - `LISTO: ['ENTREGADO']`
  - `ENTREGADO: []`
  - `CANCELADO: []`
- `pedidos.cambiarEstado(id, nuevo)`: lee el pedido, valida la transición y actualiza con
  `UPDATE pedidos SET estado = $1 WHERE id = $2 AND estado = $3 RETURNING *`. Si `rowCount = 0`,
  relanza como transición inválida o `NOT_FOUND` según corresponda.
- `pedidos.listar({ mesaId, estado })`: SQL parametrizado, `ORDER BY creado_en ASC, id ASC`.

### Loaders

- `pedidosPorMesa` agrupa por `mesa_id` y opcionalmente filtra por estado; se completa en 010.

### Validación con Zod

```ts
const filtroPedidosSchema = z.object({
  mesaId: z.number().int().positive().optional(),
  estado: z.enum(['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO']).optional(),
});
```

### Riesgos de seguridad

- La autorización por campo es la falla 30: `Mesa.pedidos` no puede confiar en que la raíz ya
  validó.
- No permitir transiciones arbitrarias: el estado no se escribe directo desde la entrada.
- La actualización condicional evita condiciones de carrera.
- El mensaje de transición inválida no revela el estado actual salvo que el rol ya puede verlo.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `pedidos` | ❌ | ❌ | ✅ | ✅ | ✅ |
| `Mesa.pedidos` | ❌ | ❌ | ✅ | ✅ | ✅ |
| `cambiarEstadoPedido` | ❌ | ❌ | ❌ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar `pedidos`, `Mesa.pedidos` y `cambiarEstadoPedido` al SDL.
2. Implementar la tabla de transiciones en el servicio.
3. Implementar la actualización condicional y la matriz de roles.
4. Tests de CA-1 a CA-10, incluido el `UPDATE` condicional que evita la carrera.

## 8. Fuera de alcance

- La pantalla `barra.html` (020).
- Notificaciones en tiempo real (polling cada 10 s se cubre en 020).
- Historial de cambios de estado.
- Cancelación por parte del cliente: `cambiarEstadoPedido` es solo para personal.

## 9. Decisiones y preguntas resueltas

- `pedidos` permite BARISTA, MOZO y ADMIN, y `cambiarEstadoPedido` solo BARISTA y ADMIN, tal como
  marcan los comentarios del SDL de referencia del PDF. El texto de la funcionalidad 6 dice
  "personal", pero prevalece la regla específica del SDL (el mismo criterio que se usa para
  `producto(id)`).
- Con la paginación de 014, `pedidos` sin `limit` devuelve como máximo 20. "Sin filtro devuelve
  todos" (CA-2) vale dentro de ese tope; la barra (020) pide `limit: 50`.
- `CANCELADO` solo desde `PENDIENTE`; desde `EN_PREPARACION` o `LISTO` no se cancela.
- El orden de la cola es por antigüedad ascendente.
- El estado legacy `abierto` se migra a `PENDIENTE` en 004 y se vuelve a probar acá.
