# Especificación: 023 · Menú de mesa (React del TP3) migrado a GraphQL

**Rama**: `feature/023-menu-mesa-graphql`

**Creada**: 2026-12-11

**Estado**: Aprobada e implementada (PR #36). Cerrada el 2026-12-12: la adaptación de los E2E (T020)
y la verificación de SC-003 pasan a la 022, que define el entorno E2E.

**Dueño**: Ignacio

**Tipo**: opcional del enunciado (+10 puntos): «migrar el menú de mesa del TP3 (React) a esta API,
reemplazando los handlers `http` de MSW 2 por handlers `graphql.query` y `graphql.mutation`, y los
esquemas Zod de REST por esquemas de cada operación».

**Depende de**: 001 (contrato SDL), 002/003 (`productos` con `precio`). Para usarse contra la API real
depende además de 004 (`crearPedido`) y 005 (`pedido`). Los tests de esta spec **no** dependen de
ellas: usan MSW con el contrato del SDL.

**Entrada**: el cliente escanea el QR de su mesa (`/?mesa=4`), arma el pedido en el menú React del
TP3 y lo confirma. Hoy ese menú habla con la API REST (`GET /productos`, `POST /pedidos`,
`GET /pedidos/:id`). Pasa a hablar **solamente** con `POST /graphql`, con tres operaciones con
nombre, pidiendo solo los campos que muestra.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Un único cliente GraphQL (Prioridad: P1)

El menú tiene un solo punto de salida a la red, `consultar(operacion, variables)`, que entiende las
respuestas de GraphQL (los errores llegan en `errors` aunque el HTTP sea 200).

**Prueba independiente**: tests de integración del cliente con MSW (`graphql.link`).

**Criterios de aceptación**:

- **CA-1**: **Dado** una operación del menú, **cuando** se llama a `consultar(operacion, variables)`,
  **entonces** se hace **un** `POST /graphql` con `Content-Type: application/json` y el cuerpo
  `{ operationName, query, variables }`, donde `query` es el texto **constante** de la operación y
  `operationName` su nombre.
- **CA-2**: **Dado** la mesa 4 y un carrito con 2 «Expreso Mediano Colombia» (id 5) y 1 «Muffin de
  chocolate» (id 19), **cuando** se confirma, **entonces** la petición `CrearPedido` lleva
  `variables = { input: { mesaId: 4, items: [ { productoId: "5", cantidad: 2 },
  { productoId: "19", cantidad: 1 } ] } }` y el texto de `query` es idéntico a la constante (ningún
  valor del usuario se interpola en la consulta).
- **CA-3**: **Dado** una respuesta HTTP 200 con `errors: [{ message, extensions: { code } }]`,
  **cuando** se procesa, **entonces** `consultar` rechaza con `ErrorApi` cuyo `message` es el del
  primer error y cuyo `codigo` es su `extensions.code`.
- **CA-4**: **Dado** una respuesta HTTP 4xx o 5xx que trae `errors` (por ejemplo, la validación de
  Apollo responde 400), **cuando** se procesa, **entonces** también rechaza con `ErrorApi` con el
  `message` y el `codigo` del servidor; si no trae `errors` legibles, rechaza con `ErrorApi`
  «La API respondió con un error» y `codigo` `HTTP_<status>`.
- **CA-5**: **Dado** que la API no responde (error de red), **cuando** se consulta, **entonces**
  rechaza con `ErrorApi` «No se pudo conectar con la API» y `codigo` `SIN_CONEXION`.
- **CA-6**: **Dado** una respuesta cuyo `data` no cumple el esquema Zod de la operación, o un cuerpo
  que no es JSON, **cuando** se procesa, **entonces** rechaza con `ErrorContrato` («La respuesta de la
  API no cumple el contrato»).
- **CA-7**: **Dado** el código fuente del menú (`src/**/*.ts(x)`, sin tests), **cuando** se inspecciona,
  **entonces** el único archivo que llama a `fetch(` es `src/api/graphql.ts`, y ninguno usa
  `dangerouslySetInnerHTML` ni `innerHTML`.

### Historia 2 · Menú con solo los campos necesarios (Prioridad: P1)

- **CA-8**: **Dado** la operación `MenuProductos`, **cuando** se inspecciona, **entonces** pide
  `productos` con `id`, `tipo`, `nombre`, `precio`, `tamanio` y `variedad { nombre descripcion }`, y
  **no** pide `gramosCafe`.
- **CA-9**: **Dado** que la API devuelve el «Expreso Mediano Colombia» con `precio: 7360`, **cuando** el
  cliente elige Expreso → Mediano → Colombia, **entonces** ve «$7.360»; y **dado** que la API devuelve
  otro precio (9999) para el mismo producto, **entonces** ve «$9.999» (el front no recalcula precios).
- **CA-10**: **Dado** la respuesta GraphQL (`id: "5"`, `tipo: EXPRESO`, `tamanio: "Mediano"`,
  `variedad: {…}`; pastelería con `tamanio` y `variedad` en `null`), **cuando** se convierte,
  **entonces** el dominio recibe `id: 5`, `tipo: 'expreso'` (`'filtrado'`, `'pasteleria'`) y la
  pastelería sin tamaño ni variedad.
- **CA-11**: **Dado** un café que llega sin `tamanio` o sin `variedad`, o con un `id` que no es un
  entero positivo, **cuando** se valida, **entonces** el menú muestra «La respuesta de la API no cumple
  el contrato» y el botón «Reintentar».
- **CA-12**: **Dado** que `MenuProductos` responde `errors` (por ejemplo `INTERNAL_SERVER_ERROR`
  «Error interno del servidor.»), **cuando** carga el menú, **entonces** se muestra ese mensaje en una
  alerta con «Reintentar», y al reintentar con la API sana se ve el menú.

### Historia 3 · Confirmar y seguir el pedido (Prioridad: P1)

- **CA-13**: **Dado** un carrito válido en la mesa 4, **cuando** se confirma y la API responde
  `crearPedido { id: "31", estado: PENDIENTE, total: 17220, mesa: { numero: 4 } }`, **entonces** se ve
  el número 31, el estado «pendiente» y el total «$17.220» **de la respuesta**, y el carrito queda
  vacío. Si la API responde otro total (99999), se muestra «$99.999»: el total es el de la API.
- **CA-14**: **Dado** que no hay mesa en la URL (retiro en la barra), **cuando** se confirma,
  **entonces** `input` **no** lleva `mesaId`, y la respuesta con `mesa: null` se acepta.
- **CA-15**: **Dado** que `CrearPedido` responde `BAD_USER_INPUT` «La cantidad de cada producto debe
  estar entre 1 y 20.», **cuando** se confirma, **entonces** se ve ese mensaje y el carrito **se
  conserva**; al reintentar con éxito se confirma y recién ahí se vacía.
- **CA-16**: **Dado** un `message` de error con HTML (`<img src=x onerror=alert(1)>`), **cuando** se
  muestra, **entonces** aparece como texto literal y no se crea ningún elemento `img`.
- **CA-17**: **Dado** un pedido confirmado (id 31), **cuando** se toca «Actualizar estado»,
  **entonces** se ejecuta `SeguirPedido` con `variables = { id: "31" }` y, si la API responde
  `EN_PREPARACION`, se ve «en preparación» con el mismo total.
- **CA-18**: **Dado** que `SeguirPedido` responde `pedido: null` (id inexistente), **cuando** se
  actualiza, **entonces** se ve «No encontramos el pedido.» y se conservan los datos anteriores.
- **CA-19**: **Dado** cada valor de `EstadoPedido`, **cuando** se muestra, **entonces** se ve su
  etiqueta: `PENDIENTE` → «pendiente», `EN_PREPARACION` → «en preparación», `LISTO` → «listo»,
  `ENTREGADO` → «entregado», `CANCELADO` → «cancelado».

### Casos borde

- Mesa fuera de 1–10 o mal formada en la URL → retiro en la barra (comportamiento del TP3, sin cambios).
- Un mismo producto agregado dos veces se envía como **un** ítem con la cantidad sumada (la 004
  rechaza productos repetidos, CA-11 de la 004).
- Más de 20 unidades de un producto → la API responde `BAD_USER_INPUT`; se aplica CA-15.
- Origen con tilde («Etiopía»): se muestra tal cual llega.

## Requisitos *(obligatorio)*

- **FR-001**: El menú MUST hablar solo con `POST /graphql`; las rutas REST `/api/productos` y
  `/api/pedidos` dejan de usarse.
- **FR-002**: Un único módulo (`src/api/graphql.ts`) MUST hacer `fetch` y exponer
  `consultar(operacion, variables)`.
- **FR-003**: Cada operación MUST tener nombre, estar definida como constante y llevar su propio
  esquema Zod de respuesta. Los valores del usuario MUST viajar solo en `variables`.
- **FR-004**: Las respuestas MUST validarse con Zod antes de llegar a los componentes; los esquemas
  REST (`errorSchema`, `pedidoSchema`, `crearPedidoSchema`) se eliminan.
- **FR-005**: El precio y el total MUST salir de la API (`Producto.precio`, `Pedido.total`). El
  subtotal del carrito es una suma de precios de la API para mostrar antes de confirmar; el total
  confirmado es siempre el de la respuesta.
- **FR-006**: Los mensajes de error MUST mostrarse como texto de React (escapado); prohibido
  `dangerouslySetInnerHTML`.
- **FR-007**: El servidor de desarrollo de Vite MUST redirigir `/graphql` a la API
  (`http://localhost:3000`) **sin** reescribir el `Host` (`changeOrigin: false`), para que el chequeo
  de `Origin` del middleware anti-CSRF del TP4 siga pasando.
- **FR-008**: Los tests MUST usar `graphql.link('http://localhost:5173/graphql')` de MSW 2 con
  `graphql.query` / `graphql.mutation` por nombre de operación.
- **FR-009**: El menú MUST vivir en `menu-mesa/` con su propio `package.json`; MUST NOT cambiar las
  dependencias de la raíz ni `docker-compose.yml`/`Dockerfile`.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  pedido(id: ID!): Pedido
}

type Mutation {
  crearPedido(input: NuevoPedidoInput!): Pedido!
}

type Producto { id: ID!  tipo: TipoProducto!  nombre: String!  tamanio: String  variedad: Variedad  precio: Int! }
type Variedad { nombre: String!  descripcion: String! }
type Pedido { id: ID!  mesa: Mesa  estado: EstadoPedido!  total: Int! }
type Mesa { numero: Int! }

input ItemPedidoInput { productoId: ID!  cantidad: Int! }
input NuevoPedidoInput { mesaId: Int  items: [ItemPedidoInput!]! }
```

Operaciones del menú (constantes en `src/api/operaciones.ts`):

```graphql
query MenuProductos {
  productos { id tipo nombre precio tamanio variedad { nombre descripcion } }
}

mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}

query SeguirPedido($id: ID!) {
  pedido(id: $id) { id estado total mesa { numero } }
}
```

## Casos de error

| Situación | `extensions.code` | Qué muestra el menú | CA |
|---|---|---|---|
| Error esperado de la API (cantidad, mesa, producto) | `BAD_USER_INPUT` | el `message` tal cual; el carrito se conserva | CA-15 |
| Rate limit o costo | `TOO_MANY_REQUESTS` | el `message`; se puede reintentar | CA-3 |
| Error interno | `INTERNAL_SERVER_ERROR` | «Error interno del servidor.» + Reintentar | CA-12 |
| Documento inválido (HTTP 400 de Apollo) | `GRAPHQL_VALIDATION_FAILED` | el `message` | CA-4 |
| Sin conexión | — (`SIN_CONEXION`) | «No se pudo conectar con la API» | CA-5 |
| Respuesta fuera de contrato | — (`ErrorContrato`) | «La respuesta de la API no cumple el contrato» | CA-6, CA-11 |
| Pedido inexistente | — (`pedido: null`) | «No encontramos el pedido.» | CA-18 |

## Riesgos de seguridad

- **Inyección GraphQL (fallas 1–4)**: operaciones constantes y valores en `variables` (CA-1, CA-2).
- **XSS (fallas 5–7)**: mensajes y nombres como texto de React (CA-7, CA-16).
- **CSRF (falla 8)**: el menú no usa sesión. Sin sesión, el middleware del TP4 no exige token, pero
  sí que `Origin` coincida con `Host`: por eso el proxy no reescribe el `Host` (FR-007). Apollo
  `csrfPrevention` se cumple con `Content-Type: application/json`.
- **Exposición de datos (falla 30)**: el menú no pide `Mesa.pedidos` ni ningún campo de personal.
- **Confianza en el cliente**: precio y total vienen del servidor (FR-005); el carrito no manda
  precios (CA-2).

## Criterios de éxito

- **SC-001**: `npm test` de `menu-mesa/` en verde, con los tests nombrados por su `CA-n`.
- **SC-002**: `npm run build` (TypeScript `strict`, sin `any`) y `npm run lint` sin errores.
- **SC-003**: Con la API real levantada (después de la 004 y la 005), en DevTools se ve **un**
  `POST /graphql` para cargar el menú y uno para confirmar. Se verifica en la 022, porque necesita el
  mismo entorno con la API real que los E2E.

## Supuestos

- La 004 responde los mensajes de su tabla de errores; los tests usan esos textos como ejemplo, pero
  el menú muestra cualquier `message` que llegue.
- Fuera de alcance: los E2E de Playwright del TP3 (`menu-mesa/e2e/`), que se adaptan en la 022 porque
  dependen del entorno E2E que define esa spec (API con `NODE_ENV=test`, base real, `resetear` y
  `sembrar`); Docker para el menú; reseñas y login desde el menú.
