# Especificación: 006 · Cola de la barra y estados del pedido

**Rama**: `feature/006-cola-transiciones`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: C

**Depende de**: 004 (pedidos con `estado` del enum y `estadoPublico()`). **La usan**: 010, 016, 020.

**Entrada**: el personal ve la cola de pedidos y avanza cada pedido por sus estados. Solo se permiten
las transiciones del negocio: `PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO`, y `CANCELADO` solo
desde `PENDIENTE`.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El personal ve la cola (Prioridad: P1)

Como barista o mozo, quiero ver los pedidos filtrados por estado y por mesa, del más viejo al más
nuevo, para prepararlos en orden.

**Prueba independiente**: con sesión de barista, `query Cola { pedidos(estado: PENDIENTE) { id } }`.

**Criterios de aceptación**:

- **CA-1**: **Dado** tres pedidos pendientes creados en orden A, B, C, **cuando** un barista consulta
  `pedidos(estado: PENDIENTE)`, **entonces** recibe A, B y C en ese orden (más viejo primero).
- **CA-2**: **Dado** pedidos en varias mesas, **cuando** un mozo consulta `pedidos(mesaId: 3)`,
  **entonces** solo recibe los de la mesa 3. Con `mesaId` y `estado` juntos se aplican los dos.
- **CA-3**: **Dado** pedidos en varios estados, **cuando** un admin consulta `pedidos` sin filtros,
  **entonces** recibe todos.
- **CA-4**: **Dado** un pedido viejo del REST con `estado = 'abierto'`, **cuando** se filtra por
  `PENDIENTE`, **entonces** aparece (y con `'preparando'` aparece en `EN_PREPARACION`).
- **CA-5**: **Dado** una mesa que no existe (`mesaId: 999`), **cuando** se consulta, **entonces** la
  lista es vacía, sin error.
- **CA-6**: **Dado** un anónimo, **cuando** consulta `pedidos`, **entonces** recibe
  `UNAUTHENTICATED`. **Dado** un cliente, recibe `FORBIDDEN`.

### Historia 2 · El barista avanza un pedido (Prioridad: P1)

**Criterios de aceptación**:

- **CA-7**: **Dado** un pedido `PENDIENTE`, **cuando** un barista lo pasa a `EN_PREPARACION`, luego a
  `LISTO` y luego a `ENTREGADO`, **entonces** cada `cambiarEstadoPedido` devuelve el pedido con el
  estado nuevo y la base lo guarda.
- **CA-8**: **Dado** un pedido `PENDIENTE`, **cuando** un admin lo pasa a `CANCELADO`, **entonces**
  queda cancelado.
- **CA-9**: **Dado** un pedido en `EN_PREPARACION`, `LISTO` o `ENTREGADO`, **cuando** se lo intenta
  pasar a `CANCELADO`, **entonces** responde `BAD_USER_INPUT` con «No se puede pasar un pedido de
  EN_PREPARACION a CANCELADO.» (con el estado correspondiente) y el estado no cambia.
- **CA-10**: **Dado** cualquier transición no permitida (retroceder, saltear un paso, repetir el
  mismo estado o salir de `ENTREGADO`/`CANCELADO`), **cuando** se intenta, **entonces** responde
  `BAD_USER_INPUT` y el estado no cambia.
- **CA-11**: **Dado** un id que no existe o no es válido, **cuando** se cambia su estado, **entonces**
  responde `NOT_FOUND` con «Pedido no encontrado.».
- **CA-12**: **Dado** un mozo, **cuando** intenta `cambiarEstadoPedido`, **entonces** recibe
  `FORBIDDEN` (el contrato lo permite solo a BARISTA y ADMIN). Un anónimo recibe `UNAUTHENTICATED` y
  un cliente `FORBIDDEN`.
- **CA-13**: **Dado** dos baristas que pasan el mismo pedido `PENDIENTE` a `EN_PREPARACION` al mismo
  tiempo, **cuando** se ejecutan las dos mutaciones en paralelo, **entonces** una tiene éxito y la
  otra recibe `BAD_USER_INPUT` (no hay doble transición).

### Historia 3 · La máquina de estados es una regla de dominio (Prioridad: P1)

**Criterios de aceptación**:

- **CA-14**: **Dado** la función pura de transiciones, **cuando** se evalúan los 25 pares
  (desde, hacia) de los 5 estados, **entonces** exactamente 4 son válidos:
  `PENDIENTE→EN_PREPARACION`, `EN_PREPARACION→LISTO`, `LISTO→ENTREGADO` y `PENDIENTE→CANCELADO`.

### Historia 4 · Los pedidos de una mesa son solo para el personal (Prioridad: P1)

**Criterios de aceptación**:

- **CA-15**: **Dado** un barista, mozo o admin, **cuando** consulta
  `pedido(id) { mesa { pedidos(estado: PENDIENTE) { id } } }`, **entonces** recibe los pedidos
  pendientes de esa mesa.
- **CA-16**: **Dado** un anónimo o un cliente, **cuando** pide el campo `Mesa.pedidos`, **entonces**
  recibe `FORBIDDEN`/`UNAUTHENTICATED` en ese campo y `mesa` queda `null`; el resto del pedido se
  devuelve (falla 30).
- **CA-17**: **Dado** las operaciones `pedidos` y `cambiarEstadoPedido`, **cuando** se invocan,
  **entonces** ya no responden `NOT_IMPLEMENTED`.

### Casos borde

- `estado` fuera del enum → error de coerción de GraphQL.
- Pedido en un estado legado desconocido (dato corrupto) → `INTERNAL_SERVER_ERROR` genérico y log.

## Requisitos *(obligatorio)*

- **FR-001**: `pedidos` MUST exigir rol BARISTA, MOZO o ADMIN; `cambiarEstadoPedido`, BARISTA o ADMIN;
  `Mesa.pedidos`, BARISTA, MOZO o ADMIN.
- **FR-002**: La regla de transiciones MUST vivir en una función pura de `src/services/`, sin acceso a
  la base, y el servicio MUST usarla.
- **FR-003**: El cambio de estado MUST ser atómico: un `UPDATE` condicionado al estado de origen.
- **FR-004**: Los listados MUST ordenarse por fecha de creación ascendente.
- **FR-005**: Los filtros MUST viajar como parámetros `$n`.

## Contrato (fragmento del SDL, sin cambios)

```graphql
enum EstadoPedido { PENDIENTE EN_PREPARACION LISTO ENTREGADO CANCELADO }

type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido): [Pedido!]!                    # BARISTA, MOZO, ADMIN
}

type Query {
  pedidos(mesaId: Int, estado: EstadoPedido): [Pedido!]!       # BARISTA, MOZO, ADMIN
}

type Mutation {
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido! # BARISTA, ADMIN
}
```

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | «Necesitás iniciar sesión.» | CA-6, CA-12, CA-16 |
| Rol no permitido | `FORBIDDEN` | «No tenés permisos para esta operación.» | CA-6, CA-12, CA-16 |
| Transición no permitida | `BAD_USER_INPUT` | «No se puede pasar un pedido de {DESDE} a {HACIA}.» | CA-9, CA-10, CA-13 |
| Pedido inexistente | `NOT_FOUND` | «Pedido no encontrado.» | CA-11 |

`{DESDE}` y `{HACIA}` son valores del enum ya validados por GraphQL y leídos de la base: no reflejan
texto libre del usuario.

## Riesgos de seguridad

- **Fallas 18–19 (autorización)**: el TP4 dejaba ver todos los pedidos y cambiar estados sin rol. Acá
  cada resolver llama a `requiereRol` (CA-6, CA-12).
- **Falla 30 (autorización por campo)**: `Mesa.pedidos` se alcanza desde `pedido(id)`, que es
  público; el control está en el resolver del campo (CA-16). La 016 agrega el test de seguridad.
- **Condición de carrera**: `UPDATE … WHERE estado = ANY($n)` evita transiciones dobles (CA-13).
- **N+1**: listar pedidos con ítems hace una consulta por pedido hasta la 010.

## Criterios de éxito

- **SC-001**: Los tests del TP4 «lista los pedidos de todas las mesas» y «el estado de un pedido se
  puede actualizar» tienen su equivalente GraphQL en verde (CA-3, CA-7).
- **SC-002**: Los 25 pares de estados están probados (CA-14).

## Supuestos

- Los nombres del enum se guardan tal cual en `pedidos.estado` (decisión D3 de la 004). Los estados
  viejos del REST (`'abierto'`, `'preparando'`) se traducen; la normalización y el `CHECK` en la
  base van al cierre de la Fase 2, cuando se elimina la REST.
- Fuera de alcance: DataLoader (010), pantalla de la barra (020).
