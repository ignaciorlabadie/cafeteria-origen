# Especificación: 005 · Seguir un pedido

**Rama**: `feature/005-seguir-pedido`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: B

**Depende de**: 004 (tipos `Pedido`, `ItemPedido`, `Mesa` y `pedidos.service.obtenerFila`).

**Entrada**: después de enviar el pedido, el cliente sigue su estado desde la mesa sin iniciar
sesión, con el número de pedido que le devolvió `crearPedido`.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El cliente ve en qué estado está su pedido (Prioridad: P1)

**Prueba independiente**: crear un pedido y consultar `pedido(id)` sin sesión.

**Criterios de aceptación**:

- **CA-1**: **Dado** un pedido recién creado en la mesa 5, **cuando** un anónimo consulta
  `pedido(id) { id estado total mesa { numero } items { producto { nombre } cantidad subtotal } }`,
  **entonces** recibe los mismos datos que devolvió `crearPedido`, con `estado: PENDIENTE`.
- **CA-2**: **Dado** un pedido cuyo estado se cambió en la base a `'EN_PREPARACION'`, **cuando** se
  vuelve a consultar, **entonces** `estado` es `EN_PREPARACION`.
- **CA-3**: **Dado** un pedido creado por la REST del TP4 (estado `'abierto'`, sin `mesa_id`),
  **cuando** se consulta por GraphQL, **entonces** `estado` es `PENDIENTE` y `mesa` es `null`.
- **CA-4**: **Dado** un id que no existe (`"99999"`) o que no es un entero positivo (`"abc"`, `"0"`),
  **cuando** se consulta `pedido(id)`, **entonces** devuelve `null`, sin error.
- **CA-5**: **Dado** la operación `pedido`, **cuando** se la invoca, **entonces** ya no responde
  `NOT_IMPLEMENTED`.

### Historia 2 · Seguir un pedido no expone datos de otros (Prioridad: P1)

**Criterios de aceptación**:

- **CA-6**: **Dado** un pedido de otra mesa, **cuando** un anónimo lo consulta por id, **entonces**
  solo ve lo que define el contrato (`id`, `mesa`, `estado`, `items`, `total`, `creadoEn`): el tipo
  `Pedido` no tiene datos personales (nombre del cliente, usuario ni IP).
- **CA-7**: **Dado** un anónimo, **cuando** pide `pedido(id) { mesa { pedidos { id } } }`,
  **entonces** recibe `UNAUTHENTICATED` en ese campo y no ve los otros pedidos de la mesa (el
  control lo implementa la 006 y lo audita la 016; este test queda en rojo hasta la 006 y se marca
  como dependiente en `tasks.md`). Un cliente recibe `FORBIDDEN`.

## Requisitos *(obligatorio)*

- **FR-001**: `pedido(id)` MUST ser pública.
- **FR-002**: Un id inexistente o inválido MUST devolver `null` (el contrato es nullable; no se usa
  `NOT_FOUND` en lecturas por id).
- **FR-003**: El estado MUST traducirse con `estadoPublico()` de la 004.
- **FR-004**: `pedido` MUST reutilizar `pedidos.service.obtenerFila()`; no se agrega lógica nueva al
  resolver.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Query {
  pedido(id: ID!): Pedido
}
```

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Pedido inexistente o id inválido | — (devuelve `null`) | — | CA-4 |
| Anónimo pide `mesa.pedidos` | `UNAUTHENTICATED` | «Necesitás iniciar sesión.» | CA-7 |

## Riesgos de seguridad

- **IDOR / enumeración (fallas 18–19 del TP4)**: los ids son secuenciales, así que cualquiera puede
  recorrer pedidos. Se acepta porque el enunciado pide `pedido(id)` sin login y el tipo `Pedido` no
  expone datos personales (CA-6). El recorrido masivo lo acota el rate limit y el límite de costo
  (014). Alternativa descartada: un código aleatorio de seguimiento, porque cambia el contrato.
- **Falla 30 (autorización por campo)**: desde un pedido público se llega a `Mesa.pedidos`, que no
  es público (CA-7).

## Criterios de éxito

- **SC-001**: El test del TP4 «GET /api/pedidos/:id devuelve el pedido con sus items» tiene su
  equivalente GraphQL en verde (CA-1).

## Supuestos

- Fuera de alcance: listados y cambios de estado (006).
