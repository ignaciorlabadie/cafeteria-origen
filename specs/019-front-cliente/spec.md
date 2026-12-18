# Especificación: 019 · Cliente GraphQL del front (`graphql.js`) y sitio migrado

**Rama**: `feature/019-front-cliente`

**Creada**: 2026-12-12

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio (reasignada desde Emmanuel el 12/12 para destrabar la 020, la 021 y la 022)

**Depende de**: 001 (`/graphql`, CSRF, formato de errores), 002 (`productos`), 003 (`precio`), 004
(`crearPedido`), 007 (`resenas`, `crearResena`) y 008 (`login`, `logout`, `yo`). **La usan**: 020
(`barra.js`), 021 (`admin.js`) y 022 (E2E).

**Entrada**: el sitio público (`index.html` + `js/app.js`) deja de hablar con REST. Un único módulo,
`js/graphql.js`, expone `consultar(operacion, variables)` y es el único archivo del front que hace
`fetch`. El sitio define sus operaciones como constantes con nombre, manda los valores del usuario en
`variables`, pide solo los campos que muestra y muestra los errores con `textContent` sin perder el
estado de la pantalla (el carrito).

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Un único cliente GraphQL (Prioridad: P1)

Como desarrollador del front, necesito una sola función para hablar con la API, que maneje el token
anti-CSRF y convierta los `errors` de GraphQL en un rechazo, para que ninguna pantalla repita esa
lógica ni haga su propio `fetch`.

**Por qué esta prioridad**: la 020, la 021 y la 022 dependen de este contrato.

**Prueba independiente**: cargar `graphql.js` con un `fetch` falso y llamar a `consultar`.

**Criterios de aceptación**:

- **CA-1**: **Dado** `window.consultar`, **cuando** se llama con `query Yo { yo { id } }` y
  `{ a: 1 }`, **entonces** hace **un** `fetch` a `/graphql` con método `POST`,
  `credentials: 'same-origin'`, `Content-Type: application/json` y el cuerpo
  `{ "query": <operación>, "variables": { "a": 1 } }`. Sin variables, manda `{}`.
- **CA-2**: **Dado** la cookie `csrf=abc` en `document.cookie`, **cuando** se llama a `consultar`,
  **entonces** el header `X-CSRF-Token` vale `abc`. **Dado** que no hay cookie `csrf`, **entonces**
  no se manda ese header.
- **CA-3**: **Dado** una respuesta `200 { "data": { "yo": null } }`, **cuando** se llama a
  `consultar`, **entonces** la promesa resuelve con `{ yo: null }`.
- **CA-4**: **Dado** una respuesta HTTP 200 con
  `errors: [{ message: "La cantidad debe estar entre 1 y 20", extensions: { code: "BAD_USER_INPUT" } }]`,
  **cuando** se llama a `consultar`, **entonces** la promesa **rechaza** con un `Error` cuyo `message`
  es ese texto y cuyo `code` es `BAD_USER_INPUT`, aunque también venga `data`.
- **CA-5**: **Dado** una respuesta `403 { "error": "Token anti-CSRF inválido o ausente." }` (fuera
  del formato GraphQL), **entonces** rechaza con ese texto y `code` `FORBIDDEN`. **Dado** que el
  `fetch` falla o el cuerpo no es JSON, **entonces** rechaza con «Error de conexión con el servidor.»
  y `code` `INTERNAL_SERVER_ERROR`.
- **CA-6**: **Dado** una operación sin nombre (`{ yo { id } }` o `query { yo { id } }`), **cuando** se
  llama a `consultar`, **entonces** rechaza con «La operación debe tener nombre.» **sin** hacer `fetch`.

### Historia 2 · El sitio público habla solo con `/graphql` (Prioridad: P1)

Como cliente de la cafetería, quiero ver el menú, armar mi pedido y dejar una reseña igual que antes,
pero con menos datos viajando por la red.

**Prueba independiente**: pedir `GET /`, `GET /js/app.js` y `GET /js/graphql.js` y revisar su
contenido; recorrer el sitio a mano con DevTools.

**Criterios de aceptación**:

- **CA-7**: **Dado** el servidor, **cuando** se pide `GET /`, **entonces** responde 200, carga
  `/js/graphql.js` **antes** que `/js/app.js` y no tiene `<script>` inline (CSP de la 001).
- **CA-8**: **Dado** `/js/graphql.js` y `/js/app.js`, **cuando** se inspeccionan, **entonces** `fetch(`
  aparece en `graphql.js` y **no** en `app.js`.
- **CA-9**: **Dado** `/js/app.js`, **cuando** se inspecciona, **entonces** llama a `consultar(`,
  define las operaciones con nombre `CatalogoSitio`, `CrearPedido`, `ResenasSitio`, `CrearResena`,
  `SesionSitio`, `LoginSitio` y `LogoutSitio`, y **no** contiene `innerHTML`, `/api` (ninguna URL
  REST, tampoco armada por concatenación como `'/api' + url`), `${` (sin interpolar valores en las
  operaciones) ni `gramosCafe` (el menú no lo pide). La selección de
  `CatalogoSitio` es exactamente `id nombre tipo tamanio precio variedad { nombre }`.
- **CA-10**: **Dado** `GET /`, **cuando** se inspecciona el HTML, **entonces** los filtros de tipo usan
  `data-tipo="EXPRESO"`, `"FILTRADO"` y `"PASTELERIA"`; la mesa es `<input type="number">` sin el
  campo `pedido-cliente`; la sección de reseñas tiene el formulario de login (`#form-login`) con su
  `#login-feedback`, y el de reseña **no** tiene `resena-autor`.
- **CA-15**: **Dado** el carrito, **cuando** se inspeccionan `index.html` y `app.js`, **entonces** el
  carrito muestra cada ítem con su precio unitario (el que devolvió la API) y su cantidad, **sin**
  subtotales ni total: `index.html` no tiene `#resumen-total` y `app.js` no multiplica ni suma
  precios. El único total que se muestra es el que devuelve `crearPedido` (CA-12).

### Historia 3 · Errores sin perder el estado (Prioridad: P1)

Verificación manual en esta spec; los tests automáticos los escribe la 022 (ver «Excepciones»).

- **CA-11**: **Dado** un carrito con ítems, **cuando** `crearPedido` rechaza (por ejemplo con una mesa
  inexistente, `BAD_USER_INPUT`), **entonces** se muestra el `message` con `textContent` en
  `#pedido-feedback` y el carrito **no** se vacía. **Dado** un carrito vacío, **cuando** se envía el
  formulario, **entonces** no se llama a `crearPedido` y se muestra «Agregá al menos un producto.».
- **CA-12**: **Dado** un pedido aceptado, **entonces** se muestra «¡Pedido #id recibido! Total $…» con
  la mesa o «para retirar en la barra» si se envió sin mesa, y el carrito se vacía.
- **CA-13**: **Dado** un visitante sin sesión, **entonces** la sección de reseñas muestra el login y
  no el formulario de reseña. **Cuando** inicia sesión, ve «Hola, usuario», el formulario y «Salir».
  Un login fallido muestra el mensaje del servidor (el mismo para usuario o contraseña, 008) con
  `textContent`.
- **CA-14**: **Dado** una reseña con `<b>hola</b>`, **cuando** se publica, **entonces** la lista la
  muestra como texto literal.

### Casos borde

- Mesa vacía → `mesaId: null` (para retirar). Una mesa no numérica no se envía: la valida el input.
- Sesión vencida o token CSRF ausente → el 403 llega como rechazo (CA-5) y se muestra el mensaje.
- Búsqueda de más de 100 caracteres → el servidor responde `BAD_USER_INPUT` y el menú muestra el
  mensaje sin romperse.

## Requisitos *(obligatorio)*

- **FR-001**: `js/graphql.js` MUST ser el único archivo del sitio que llama a `fetch` y MUST exponer
  `window.consultar(operacion, variables)`, que devuelve una `Promise`.
- **FR-002**: `consultar` MUST rechazar si la respuesta trae `errors`, aunque el HTTP sea 200, con un
  `Error` que tenga `message` y `code`.
- **FR-003**: `consultar` MUST mandar el token de la cookie `csrf` en `X-CSRF-Token` cuando existe.
- **FR-004**: Las operaciones del sitio MUST ser constantes con nombre; los valores del usuario MUST ir
  en `variables`.
- **FR-005**: El menú MUST pedir solo `id nombre tipo tamanio precio variedad { nombre }`.
- **FR-006**: Todo dato o mensaje de la API MUST pintarse con `textContent`/`createElement`.
- **FR-007**: Si un pedido es rechazado, el carrito MUST conservarse.
- **FR-008**: El sitio MUST NOT calcular precios, subtotales ni totales (constitución IV): el carrito
  muestra el precio unitario de la API y la cantidad, y el total sale de `crearPedido` (003, 004).

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  resenas: [Resena!]!
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  crearPedido(input: NuevoPedidoInput!): Pedido!
  crearResena(texto: String!, puntaje: Int!): Resena!
}

input FiltroProductos { tipo: TipoProducto  origen: String  texto: String  precioMax: Int }
input NuevoPedidoInput { mesaId: Int  items: [ItemPedidoInput!]! }
```

Operaciones del sitio (constantes en `app.js`):

```graphql
query CatalogoSitio($filtro: FiltroProductos) {
  productos(filtro: $filtro) { id nombre tipo tamanio precio variedad { nombre } }
}
mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}
query ResenasSitio { resenas { id autor texto puntaje } }
mutation CrearResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id } }
query SesionSitio { yo { usuario rol } }
mutation LoginSitio($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }
mutation LogoutSitio { logout }
```

## Casos de error

| Situación | Origen | Qué ve el usuario | CA |
|---|---|---|---|
| Entrada inválida (cantidad, mesa inexistente, texto) | `errors[0]`, `BAD_USER_INPUT` | el `message` en el feedback del formulario | CA-4, CA-11 |
| Reseña sin sesión | `UNAUTHENTICATED` | no ocurre: sin sesión se muestra el login | CA-13 |
| Login fallido | `errors[0]` (mismo mensaje, 008) | el `message` en `#login-feedback` | CA-13 |
| Demasiados intentos de login | `TOO_MANY_REQUESTS` | el `message` | CA-4 |
| Token CSRF ausente o inválido | HTTP 403 `{ error }` | ese texto | CA-5 |
| Red caída o respuesta no JSON | — | «Error de conexión con el servidor.» | CA-5 |
| Operación sin nombre (error de programación) | `consultar` | rechazo sin `fetch` | CA-6 |

## Riesgos de seguridad

- **Inyección GraphQL (fallas 1–4)**: operaciones constantes; los valores van en `variables` (CA-9).
- **XSS (fallas 5–7)**: salida con `textContent`; ningún `innerHTML` (CA-9, CA-14).
- **CSRF (falla 8)**: `consultar` reenvía la cookie `csrf` en `X-CSRF-Token` (doble envío del TP4) y
  manda `Content-Type: application/json`, que también exige `csrfPrevention` de Apollo (CA-1, CA-2).
- **Fuerza bruta (falla 12/26)**: el login del sitio usa la misma mutación con límite por intento.
- **Autorización (fallas 18–19)**: ocultar el formulario de reseña es solo UX; el servidor exige
  sesión en `crearResena` (007).

## Criterios de éxito

- **SC-001**: En DevTools, cargar el menú hace **un** `POST /graphql` para el catálogo y ninguna
  petición a `/api/`.
- **SC-002**: El recorrido E2E «cliente arma y envía un pedido» de la 022 pasa.

## Excepciones a la constitución (justificadas, Gobernanza)

- **CA-11 a CA-14 sin test propio en esta spec (principio II).** Son interacciones del navegador
  (DOM, eventos) y el repo no tiene entorno DOM para Vitest; agregar uno sería una dependencia nueva.
  La spec 022 (E2E con Playwright) MUST incluir tests cuyo nombre empiece con `019 CA-11`,
  `019 CA-12`, `019 CA-13` y `019 CA-14`. Queda anotado en la fila de la 022 de `ROADMAP.md`. Mismo
  criterio que la 020 con sus CA-3 a CA-8.
- **Sin `npm run test:e2e` antes del PR (flujo de trabajo).** El script llega con la 022. Hasta
  entonces se corre el resto de la batería y la verificación manual de `plan.md`.
- **Archivos escritos sin `/speckit-specify`, `/speckit-plan` ni `/speckit-tasks` (principio I).** Se
  redactaron directamente con la estructura de Spec-Kit y el formato condensado de `AGENTS.md`
  (tres archivos), y se revisaron con `/speckit-analyze` antes del PR.

## Supuestos

- El seed tiene el usuario `cliente` (rol `CLIENTE`) para probar las reseñas.
- `/api/csrf-token` sigue existiendo para otros clientes, pero el sitio no lo necesita: la cookie
  `csrf` la setea el login (`crearSesion`).
- Fuera de alcance: `admin.js` (021), `barra.html` (020), borrar las rutas REST, E2E (022).
