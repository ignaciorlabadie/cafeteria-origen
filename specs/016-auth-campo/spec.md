# Especificación: 016 · Autorización por campo (falla 30)

**Rama**: `feature/016-auth-campo`

**Creada**: 2026-12-08

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Juan

**Depende de**: 004 (`crearPedido`, para armar el pedido de prueba) y 006 (guard en `Mesa.pedidos`). **La citan**: 005 (CA-7) y 006 (CA-16).

**Entrada**: la query pública `pedido(id)` permite llegar a `Pedido.mesa` y, desde ahí, a
`Mesa.pedidos`, que lista los pedidos de una mesa. Ese campo es solo para el personal: un anónimo o un
cliente que lo pida reciben un error de autorización en ese campo y no ven esos datos, aunque el resto
del pedido se resuelva.

## Riesgo (falla 30)

El control de la query raíz no alcanza porque `pedido(id)` es pública a propósito (005). El campo
sensible no es la raíz sino la relación: `pedido { mesa { pedidos } }` es una consulta válida y barata
que, sin control en el resolver del campo, devuelve los pedidos de toda la mesa a cualquiera que
conozca el id de un pedido. Es la falla 30: *autorización por campo ausente*.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El campo sensible controla el rol, no solo la raíz (Prioridad: P1)

**Prueba independiente**: crear un pedido en la mesa 3 y, como anónimo, consultar
`pedido(id) { id estado mesa { pedidos { id } } }`.

**Criterios de aceptación**:

- **CA-1**: **Dado** un pedido de la mesa 3 y un **anónimo**, **cuando** consulta
  `pedido(id) { id estado mesa { pedidos { id } } }`, **entonces** el campo `mesa.pedidos` responde
  `UNAUTHENTICATED`, `mesa` queda `null`, y `pedido.id` y `pedido.estado` se devuelven normalmente.
- **CA-2**: **Dado** el mismo pedido y un **cliente** (rol CLIENTE), **cuando** hace la misma consulta,
  **entonces** el campo `mesa.pedidos` responde `FORBIDDEN`, `mesa` queda `null` y el resto del pedido
  se devuelve.
- **CA-3**: **Dado** un **barista**, un **mozo** o un **admin**, **cuando** consultan
  `pedido(id) { mesa { pedidos(estado: PENDIENTE) { id } } }`, **entonces** reciben los pedidos
  pendientes de esa mesa (los mismos `id` que devuelve `pedidos(mesaId: 3, estado: PENDIENTE)`).
- **CA-4**: **Dado** un anónimo, **cuando** consulta la raíz `pedidos { id }`, **entonces** recibe
  `UNAUTHENTICATED`; **dado** un cliente, recibe `FORBIDDEN`.
- **CA-5**: **Dado** un anónimo o un cliente, **cuando** piden
  `pedido(id) { mesa { pedidos(estado: PENDIENTE) { id } } }`, **entonces** el filtro no cambia nada:
  sigue `UNAUTHENTICATED`/`FORBIDDEN` (el rol se controla antes que los argumentos del campo).
- **CA-6**: **Dado** un anónimo, un cliente o un mozo, **cuando** intenta
  `cambiarEstadoPedido(id: "1", estado: EN_PREPARACION)`, **entonces** recibe `UNAUTHENTICATED`,
  `FORBIDDEN` y `FORBIDDEN` respectivamente (la mutación es solo BARISTA/ADMIN).
- **CA-7**: **Dado** el código, **cuando** se corre `npm run check:security`, **entonces** el control
  `GQL-09` verifica que el resolver de `Mesa.pedidos` llama a `requiereRol` y el checklist queda en
  verde.
- **CA-8**: **Dado** el resultado de CA-1 y CA-2, **cuando** se revisa la respuesta completa,
  **entonces** no aparece ningún `id` de pedido de la mesa (ni en `data` ni en un mensaje de error):
  el error no filtra datos de los otros pedidos.

### Casos borde

- `Mesa.pedidos` es `[Pedido!]!` (no nulo): el error del campo se propaga hasta `Pedido.mesa`
  (nullable), que queda `null`. Es el comportamiento estándar de GraphQL y el test lo verifica (CA-1,
  CA-2).
- Un id de pedido inexistente sigue devolviendo `null` sin error (005, CA-4); este spec no lo cambia.
- La caché de los DataLoaders es por petición (010): un usuario no ve los pedidos cacheados por otro.

## Requisitos *(obligatorio)*

- **FR-001**: `Mesa.pedidos` MUST exigir BARISTA, MOZO o ADMIN con `requiereRol`; un anónimo recibe
  `UNAUTHENTICATED` y un cliente `FORBIDDEN`.
- **FR-002**: El control MUST estar en el resolver **del campo** `Mesa.pedidos`, no solo en la query
  raíz (falla 30).
- **FR-003**: El error MUST propagarse de forma estándar (campo no nulo → `mesa` null) sin romper el
  resto de la respuesta (CA-1, CA-2).
- **FR-004**: `pedidos` (raíz) y `cambiarEstadoPedido` MUST mantener su control de rol (006, CA-4 y
  CA-6 de este spec).
- **FR-005**: La batería MUST correr en `npm run test:seguridad` y el control estático en
  `npm run check:security`.

## Contrato (fragmento del SDL, sin cambios)

```graphql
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
| :--- | :--- | :--- | :--- |
| Anónimo pide `Mesa.pedidos`, `pedidos` o `cambiarEstadoPedido` | `UNAUTHENTICATED` | «Necesitás iniciar sesión.» | CA-1, CA-4, CA-5, CA-6 |
| Cliente o mozo pide un campo/mutación que su rol no permite | `FORBIDDEN` | «No tenés permisos para esta operación.» | CA-2, CA-4, CA-5, CA-6 |

Los mensajes son fijos (`src/graphql/errores.ts`): no reflejan la entrada ni datos del pedido.

## Riesgos de seguridad

- **Falla 30**: el control debe estar en cada campo sensible alcanzable desde una query pública. El
  único hoy es `Mesa.pedidos`; si en el futuro se agrega otra relación hacia datos privados, lleva su
  `requiereRol`.
- **Fugas por error**: el mensaje de error no incluye ids ni datos de la mesa (CA-8). `formatError`
  (001) tampoco expone stack ni SQL.
- **IDOR (fallas 18–19 del TP4)**: `pedido(id)` es pública por diseño (005); lo que se protege es la
  relación que expone pedidos de terceros.
- **Costo/N+1**: el control de rol corre antes de resolver la lista; con 010 la obtiene un loader
  por petición.

## Criterios de éxito

- **SC-001**: 0 pedidos de una mesa visibles para un anónimo o un cliente a través de
  `pedido(id) { mesa { pedidos } }`.
- **SC-002**: `SEGURIDAD-GRAPHQL.md` documenta la falla 30 (qué es, cómo se observó, corrección, test y
  reflexión).
- **SC-003**: `check:security` incluye `GQL-09` y queda en verde.

## Supuestos

- El guard (`requiereRol`) lo implementa la 006 en `src/graphql/resolvers/Mesa.ts`; la 016
  aporta los tests de seguridad, el control `GQL-09` y la reflexión. No agrega lógica de dominio.
- Fuera de alcance: cambios en el SDL y normalización de estados en la base (cierre de Fase 2).