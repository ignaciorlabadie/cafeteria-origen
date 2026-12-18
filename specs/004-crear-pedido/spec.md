# Especificación: 004 · Crear pedido

**Rama**: `feature/004-crear-pedido`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: B

**Depende de**: 001, 003 (`Producto.precio`). **La usan**: 005, 006, 010.

**Entrada**: el cliente arma un pedido desde la mesa (o para retirar en la barra) y lo envía. El
servidor valida mesa, productos y cantidades, calcula el total con `calcularPrecio()` y lo deja en
estado `PENDIENTE`. Para poder referenciar mesas se agrega la tabla `mesas`.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El cliente envía su pedido (Prioridad: P1)

Como cliente sentado en una mesa, quiero enviar mi pedido sin registrarme y ver el total que voy a
pagar.

**Prueba independiente**: `mutation CrearPedido($input: NuevoPedidoInput!)` sin sesión con un
espresso y un muffin en la mesa 3 devuelve el pedido con total y estado `PENDIENTE`.

**Criterios de aceptación**:

- **CA-1**: **Dado** la mesa 3 y el catálogo inicial, **cuando** un anónimo crea un pedido con 2
  «Espresso Pocillo Colombia» y 1 «Muffin de chocolate», **entonces** recibe un `Pedido` con
  `estado: PENDIENTE`, `mesa { numero: 3 }`, 2 ítems y `total: 13980` (5740 × 2 + 2500).
- **CA-2**: **Dado** un pedido creado, **cuando** se leen sus ítems, **entonces** cada uno tiene su
  `producto` (con `nombre` y `precio`), `cantidad` y `subtotal = precio × cantidad` (11480 y 2500).
- **CA-3**: **Dado** un pedido sin `mesaId`, **cuando** se crea, **entonces** se acepta y `mesa` es
  `null` (para retirar en la barra).
- **CA-4**: **Dado** un pedido creado, **cuando** se consulta `creadoEn`, **entonces** es una fecha
  ISO 8601 válida y cercana al momento de la creación.
- **CA-5**: **Dado** un pedido creado, **cuando** se lee la base, **entonces** existe una fila en
  `pedidos` con `mesa_id` de la mesa 3 y `estado = 'PENDIENTE'`, y una fila por ítem en
  `pedido_items` con el `precio_unitario` vigente al crearlo.
- **CA-6**: **Dado** un usuario con sesión (cualquier rol), **cuando** crea un pedido enviando el
  token anti-CSRF, **entonces** se crea igual que para un anónimo.

### Historia 2 · El servidor rechaza pedidos inválidos (Prioridad: P1)

Como dueño, no quiero pedidos imposibles ni precios manipulados.

**Criterios de aceptación**:

- **CA-7**: **Dado** un pedido con 0 ítems o con 21 ítems, **cuando** se crea, **entonces** responde
  `BAD_USER_INPUT` con «El pedido debe tener entre 1 y 20 productos.» y no se guarda nada.
- **CA-8**: **Dado** un ítem con `cantidad` 0, 21 o negativa, **cuando** se crea, **entonces**
  responde `BAD_USER_INPUT` con «La cantidad de cada producto debe estar entre 1 y 20.».
- **CA-9**: **Dado** un `productoId` que no existe, que está inactivo o que no es un entero positivo
  (`"abc"`), **cuando** se crea, **entonces** responde `BAD_USER_INPUT` con «El producto solicitado
  no existe.».
- **CA-10**: **Dado** un `mesaId` que no existe (`999`), **cuando** se crea, **entonces** responde
  `BAD_USER_INPUT` con «La mesa indicada no existe.».
- **CA-11**: **Dado** el mismo producto en dos ítems, **cuando** se crea, **entonces** responde
  `BAD_USER_INPUT` con «Cada producto puede aparecer una sola vez en el pedido.».
- **CA-12**: **Dado** cualquier pedido rechazado (CA-7 a CA-11), **cuando** se cuenta, **entonces**
  la cantidad de filas de `pedidos` y `pedido_items` no cambió (nada a medio guardar).
- **CA-13**: **Dado** un cliente que manda un campo `precio` o `total` dentro del input, **cuando**
  crea el pedido, **entonces** recibe un error de validación de GraphQL: el input no tiene esos
  campos y el total siempre lo calcula el servidor.
- **CA-14**: **Dado** la operación `crearPedido`, **cuando** se la invoca, **entonces** ya no responde
  `NOT_IMPLEMENTED`.

### Historia 3 · Existen las mesas (Prioridad: P1)

**Criterios de aceptación**:

- **CA-15**: **Dado** una base nueva (o `sembrar`), **cuando** se inicializa, **entonces** existen las
  mesas 1 a 10 y volver a inicializar no las duplica.
- **CA-16**: **Dado** las rutas REST del TP4, **cuando** se corre `npm test`, **entonces**
  `tests/pedidos.test.ts` y `tests/reportes.test.ts` siguen en verde: la columna `mesa` de texto y
  el estado `'abierto'` del REST conviven hasta el cierre de la Fase 2.

### Casos borde

- `mesaId: null` es igual que omitirlo (CA-3).
- `cantidad` con decimales (`1.5`) → la rechaza GraphQL (`Int`); `cantidad` de 2^31 → error de
  coerción de GraphQL, no llega al servicio.
- Un producto que se desactiva entre que el cliente ve el menú y envía el pedido → CA-9.

## Requisitos *(obligatorio)*

- **FR-001**: `crearPedido` MUST ser pública (sin sesión) y pasar por la protección anti-CSRF del
  TP4 cuando hay sesión.
- **FR-002**: El pedido MUST tener de 1 a 20 ítems, cada uno con cantidad de 1 a 20, y productos sin
  repetir.
- **FR-003**: El precio de cada ítem MUST calcularse con `calcularPrecio()` al crear el pedido y
  guardarse como `precio_unitario`; el total MUST ser la suma de `precio_unitario × cantidad`.
- **FR-004**: Mesa y productos MUST existir (y los productos estar activos); si no,
  `BAD_USER_INPUT`.
- **FR-005**: El pedido y sus ítems MUST guardarse en una sola sentencia SQL (todo o nada).
- **FR-006**: El pedido nuevo MUST quedar en estado `PENDIENTE`.
- **FR-007**: El esquema de la base MUST incluir la tabla `mesas` y la columna `pedidos.mesa_id`;
  el seed MUST crear las mesas 1 a 10.
- **FR-008**: Los tipos `Pedido`, `ItemPedido` y `Mesa` (`id`, `numero`) MUST resolverse; el campo
  `Mesa.pedidos` lo implementa la 006.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type ItemPedido { producto: Producto!  cantidad: Int!  subtotal: Int! }

type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido): [Pedido!]!   # spec 006
}

type Pedido {
  id: ID!
  mesa: Mesa              # null = para retirar en la barra
  estado: EstadoPedido!
  items: [ItemPedido!]!
  total: Int!
  creadoEn: String!       # ISO 8601
}

input ItemPedidoInput { productoId: ID!  cantidad: Int! }
input NuevoPedidoInput { mesaId: Int  items: [ItemPedidoInput!]! }

type Mutation {
  crearPedido(input: NuevoPedidoInput!): Pedido!
}
```

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| 0 o más de 20 ítems | `BAD_USER_INPUT` | «El pedido debe tener entre 1 y 20 productos.» | CA-7 |
| Cantidad fuera de 1–20 | `BAD_USER_INPUT` | «La cantidad de cada producto debe estar entre 1 y 20.» | CA-8 |
| Producto inexistente, inactivo o id inválido | `BAD_USER_INPUT` | «El producto solicitado no existe.» | CA-9 |
| Mesa inexistente | `BAD_USER_INPUT` | «La mesa indicada no existe.» | CA-10 |
| Producto repetido | `BAD_USER_INPUT` | «Cada producto puede aparecer una sola vez en el pedido.» | CA-11 |
| Campo `precio`/`total` en el input | `GRAPHQL_VALIDATION_FAILED` o `BAD_USER_INPUT` (Apollo) | Mensaje de GraphQL | CA-13 |

## Riesgos de seguridad

- **Manipulación de precios**: el input no tiene precio; el total se calcula en el servidor (CA-13).
- **Falla 1 (SQL injection)**: inserción con parámetros `$n` y arrays (`unnest($2::int[], …)`).
- **Falla 8 (CSRF)**: `crearPedido` cambia estado; con sesión exige el token (CA-6, cubierto por la
  001).
- **Abuso / costo**: los límites de 20 × 20 acotan el tamaño de un pedido; el límite del body (100 KB)
  lo agrega la 018.
- **Integridad**: inserción atómica (FR-005); un error a mitad de camino no deja pedidos sin ítems.

## Criterios de éxito

- **SC-001**: Los tests del TP4 «calcula el total del pedido» y «el total es la suma de
  calcularPrecio() por cantidad» tienen su equivalente GraphQL en verde (CA-1, CA-2).
- **SC-002**: 0 pedidos parciales en los casos de error (CA-12).

## Supuestos

- `mesaId` es el `id` de la tabla `mesas`; con el seed, `id` y `numero` coinciden en una base nueva,
  pero el contrato usa el `id`.
- El campo `cliente` (nombre libre del REST) no existe en el contrato GraphQL y queda `NULL`.
- Para que la REST siga funcionando, el pedido creado por GraphQL también completa la columna de
  texto `mesa` con el número de la mesa.
- **Las bases Docker existentes necesitan `docker compose down -v`** para tomar el esquema nuevo (los
  scripts de `docker/initdb/` solo corren con el volumen vacío). Se documenta en el README.
- Fuera de alcance: consultar un pedido (005), cola y estados (006), DataLoader (010).
