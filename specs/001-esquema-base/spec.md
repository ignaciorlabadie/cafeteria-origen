# Especificación: 001 · Esquema base de la API GraphQL

**Rama**: `feature/001-esquema-base`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Entrada**: esquema base de la API GraphQL de Cafetería Origen (migración REST → GraphQL): endpoint
único, esquema completo publicado, contexto con la sesión, formato de errores, ocultamiento de
errores internos, utilidades de test y mutaciones de preparación de datos solo para test.

> Nota sobre el formato: el enunciado del TP exige que cada spec incluya el fragmento de SDL, los
> casos de error con su `extensions.code` y el diseño. Por eso esta spec contiene más detalle técnico
> que la plantilla estándar de Spec-Kit (ver constitución, principio I). El diseño detallado va en
> `plan.md`.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Las pantallas tienen un único punto de entrada tipado (Prioridad: P1)

Como desarrollador del front (sitio, panel y cola de la barra), necesito una única dirección para
pedir datos, con un contrato publicado que diga qué tipos y operaciones existen, para que cada
pantalla pida solo lo que necesita en una sola llamada.

**Por qué esta prioridad**: todas las specs siguientes (002 a 022) construyen sobre este punto de
entrada y este contrato. Sin él no se puede implementar ninguna funcionalidad.

**Prueba independiente**: enviar a `POST /graphql` una consulta con nombre que pida `yo` y comprobar
que responde con el formato estándar (`data` / `errors`).

**Criterios de aceptación**:

- **CA-1**: **Dado** el servidor levantado, **cuando** un cliente envía `POST /graphql` con
  `Content-Type: application/json` y la consulta `query Yo { yo { id usuario rol } }`, **entonces**
  la respuesta tiene HTTP 200 y el cuerpo `{ "data": { "yo": null } }` (sin sesión).
- **CA-2**: **Dado** el servidor levantado, **cuando** se consulta el esquema publicado, **entonces**
  contiene todos los tipos, enums, inputs, queries y mutaciones del SDL de referencia (sección
  *Contrato*), con los mismos nombres y nulabilidad.
- **CA-3**: **Dado** el servidor levantado, **cuando** un cliente envía una **mutación** por
  `GET /graphql`, **entonces** la operación no se ejecuta y la respuesta es un error (HTTP 4xx), nunca
  un resultado de la mutación.
- **CA-4**: **Dado** el servidor levantado, **cuando** un cliente pide un campo que no existe en el
  esquema, **entonces** recibe un error de validación en `errors` y `data` no incluye resultados.
- **CA-5**: **Dado** el esquema SDL, **cuando** se ejecuta la generación de tipos, **entonces** se
  regeneran los tipos de resolvers sin errores, y volver a generarlos sin cambios en el SDL no
  modifica ningún archivo.

---

### Historia 2 · El usuario de la sesión llega a cada operación (Prioridad: P1)

Como integrante que implementa resolvers, necesito que cada operación conozca al usuario de la
sesión (la misma cookie del TP4) para poder decidir quién puede hacer qué.

**Por qué esta prioridad**: la autorización de todas las operaciones privadas depende de esto, y es
la forma de no reabrir las fallas 18–19 del TP4.

**Prueba independiente**: iniciar sesión con la ruta REST actual y consultar `yo` por `/graphql`
con la misma cookie.

**Criterios de aceptación**:

- **CA-6**: **Dado** un usuario con sesión iniciada (cookie `sid` válida) y rol `barista`, **cuando**
  consulta `yo` enviando el token anti-CSRF, **entonces** recibe `{ id, usuario, rol: BARISTA }` con
  sus datos.
- **CA-7**: **Dado** una cookie de sesión vencida o inventada, **cuando** se consulta `yo`,
  **entonces** la respuesta es `null`, sin error.
- **CA-8**: **Dado** un usuario sin sesión, **cuando** una operación exige sesión mediante el control
  de roles, **entonces** recibe un error con `extensions.code = UNAUTHENTICATED` y el mensaje
  «Necesitás iniciar sesión.».
- **CA-9**: **Dado** un usuario con sesión y rol `cliente`, **cuando** una operación exige el rol
  `ADMIN`, **entonces** recibe un error con `extensions.code = FORBIDDEN` y el mensaje «No tenés
  permisos para esta operación.».
- **CA-10**: **Dado** un usuario con sesión y rol `admin`, **cuando** una operación exige el rol
  `ADMIN`, **entonces** el control de roles lo deja pasar.

---

### Historia 3 · Los errores son claros para el cliente y no filtran detalles internos (Prioridad: P1)

Como cliente de la API, necesito errores con un código estable y un mensaje en castellano que pueda
mostrar tal cual; como responsable de seguridad, necesito que un error inesperado nunca exponga
stack trace, SQL ni rutas internas.

**Por qué esta prioridad**: el formato de errores es parte del contrato que usan todas las specs, y
mantener ocultos los detalles internos es la corrección de las fallas 21–22 del TP4.

**Prueba independiente**: provocar un error esperado y uno inesperado y comparar las respuestas.

**Criterios de aceptación**:

- **CA-11**: **Dado** un error esperado con cualquiera de los códigos `BAD_USER_INPUT`, `NOT_FOUND`,
  `UNAUTHENTICATED`, `FORBIDDEN` o `TOO_MANY_REQUESTS`, **cuando** se formatea la respuesta,
  **entonces** `errors[0].message` es el mensaje original y `errors[0].extensions.code` es el mismo
  código.
- **CA-12**: **Dado** un error inesperado (por ejemplo, una excepción con un mensaje que contiene
  SQL), **cuando** se formatea la respuesta, **entonces** `extensions.code` es
  `INTERNAL_SERVER_ERROR`, el mensaje es exactamente «Error interno del servidor.» y la respuesta
  no contiene `stacktrace`, `exception`, SQL ni el mensaje original.
- **CA-13**: **Dado** un error inesperado, **cuando** se formatea, **entonces** el detalle completo
  se registra en el log del servidor (y solo ahí).
- **CA-14** *(retirado por la spec 006)*: ya no quedan operaciones del contrato sin spec
  implementada; `NOT_IMPLEMENTED` dejó de emitirse al cerrar la Fase 2.
- Eliminá la línea 321 (fila de NOT_IMPLEMENTED en la tabla de errores).
- Reemplazá las líneas 221-223 por:
- **FR-010** *(retirado por la spec 006)*: ya no hay operaciones del contrato sin spec implementada;
  `NOT_IMPLEMENTED` no se emite.

---

### Historia 4 · La API sigue protegida contra CSRF (Prioridad: P2)

Como responsable de seguridad, necesito que agregar `/graphql` no reabra la falla 8 del TP4 (CSRF).

**Por qué esta prioridad**: la protección existe hoy para REST y no puede perderse al migrar.

**Prueba independiente**: enviar peticiones a `/graphql` con y sin las cabeceras requeridas.

**Criterios de aceptación**:

- **CA-15**: **Dado** el servidor levantado, **cuando** llega un `POST /graphql` con un tipo de
  contenido «simple» (`text/plain`, sin cabecera propia), **entonces** la operación no se ejecuta y
  la respuesta es HTTP 400 (protección `csrfPrevention`).
- **CA-16**: **Dado** un usuario con sesión, **cuando** envía `POST /graphql` sin el token anti-CSRF
  del TP4, **entonces** la operación no se ejecuta y la respuesta es HTTP 403.
- **CA-17**: **Dado** un usuario con sesión, **cuando** envía `POST /graphql` con el token anti-CSRF
  correcto, **entonces** la operación se ejecuta normalmente.
- **CA-18**: **Dado** una petición con cabecera `Origin` de otro sitio, **cuando** llega a
  `POST /graphql`, **entonces** se rechaza con HTTP 403.

---

### Historia 5 · Los tests arrancan siempre con los mismos datos (Prioridad: P2)

Como integrante que escribe tests E2E, necesito poder dejar la base en un estado conocido antes de
cada recorrido, sin que esa posibilidad exista fuera del entorno de test.

**Por qué esta prioridad**: los E2E de la Fase 4 dependen de esto; si estas operaciones existieran en
producción, cualquiera podría borrar los datos.

**Prueba independiente**: comparar el esquema publicado con y sin el entorno de test.

**Criterios de aceptación**:

- **CA-19**: **Dado** el entorno de test, **cuando** se ejecuta la mutación `resetear`, **entonces**
  se eliminan todos los pedidos, sus ítems y las reseñas, y la respuesta es `true`.
- **CA-20**: **Dado** el entorno de test, **cuando** se ejecuta `sembrar`, **entonces** quedan
  cargados los usuarios y el catálogo iniciales (20 productos) y la respuesta es `true`; ejecutarla
  dos veces no duplica datos.
- **CA-21**: **Dado** un entorno que no es de test (desarrollo o producción), **cuando** se invoca
  `resetear` o `sembrar`, **entonces** la operación no existe en el esquema y la respuesta es un
  error de validación.

---

### Historia 6 · Los resolvers se prueban con distintos usuarios sin levantar HTTP (Prioridad: P3)

Como integrante que implementa specs, necesito ejecutar operaciones en tests como anónimo, cliente,
barista o admin sin pasar por cookies ni HTTP.

**Por qué esta prioridad**: acelera todas las specs siguientes, pero no es visible para el usuario.

**Prueba independiente**: ejecutar `yo` con cada uno de los cuatro contextos.

**Criterios de aceptación**:

- **CA-22**: **Dado** el arnés de tests, **cuando** se ejecuta `yo` con el contexto de anónimo,
  cliente, barista y admin, **entonces** devuelve `null`, `CLIENTE`, `BARISTA` y `ADMIN`
  respectivamente.

---

### Historia 7 · Nada de lo que ya funciona se rompe (Prioridad: P1)

Como grupo, necesitamos que la migración sea gradual: las rutas REST del TP4 siguen funcionando
hasta el cierre de la Fase 2.

**Criterios de aceptación**:

- **CA-23**: **Dado** el servidor con `/graphql` montado, **cuando** se consulta `GET /api/salud`,
  **entonces** responde HTTP 200 con `{ ok: true }`.
- **CA-24**: **Dado** el servidor con `/graphql` montado, **cuando** se corren `npm test`,
  `npm run test:seguridad` y `npm run check:security`, **entonces** todos siguen en verde (28/28,
  29/29 y 37/37 al momento de escribir esta spec).

### Casos borde

- Cuerpo JSON mal formado en `POST /graphql` → error de petición (4xx), nunca
  `INTERNAL_SERVER_ERROR` con stack.
- Petición sin `query` → error de petición (4xx).
- Varias operaciones en el documento sin indicar `operationName` → error de validación.
- Sesión que vence entre dos peticiones → la segunda se trata como anónima (`yo` = `null`).
- Error lanzado con un código desconocido → se trata como inesperado (`INTERNAL_SERVER_ERROR`).
- Un error de GraphQL con `extensions.code` válido pero cuyo mensaje incluye la entrada del usuario
  → el mensaje no debe reflejar entrada sin escapar (riesgo XSS de las fallas 5–7); los mensajes son
  fijos y los arma el servidor.

## Requisitos *(obligatorio)*

### Requisitos funcionales

- **FR-001**: Toda la API GraphQL MUST atenderse en una única ruta, `/graphql`, sobre el mismo
  servidor que hoy sirve el sitio.
- **FR-002**: Las mutaciones MUST rechazarse cuando llegan por `GET`.
- **FR-003**: El esquema publicado MUST ser exactamente el contrato de la sección *Contrato*, escrito
  en un único archivo SDL que es la única fuente de verdad.
- **FR-004**: Los tipos de los resolvers MUST generarse automáticamente desde el SDL con un comando
  del proyecto (`npm run codegen`); no se escriben a mano ni usan `any`.
- **FR-005**: Cada petición MUST construir un contexto con el usuario de la sesión (o ninguno) a
  partir de la misma cookie de sesión del TP4, y con un espacio reservado para los loaders.
- **FR-006**: La query `yo` MUST devolver el usuario de la sesión (`id`, `usuario`, `rol` en
  mayúsculas) o `null`.
- **FR-007**: El sistema MUST ofrecer una forma única de crear errores esperados con los códigos
  `BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN` y `TOO_MANY_REQUESTS`.
- **FR-008**: El sistema MUST ofrecer un control de roles reutilizable que lance `UNAUTHENTICATED`
  sin sesión y `FORBIDDEN` con un rol que no está entre los permitidos.
- **FR-009**: Todo error que no sea esperado MUST responderse como `INTERNAL_SERVER_ERROR` con el
  mensaje fijo «Error interno del servidor.», sin stack trace ni detalle interno; el detalle MUST
  registrarse en el log del servidor.
- **FR-010**: Las operaciones del contrato sin spec implementada MUST responder
  `NOT_IMPLEMENTED` con el mensaje «Esta operación todavía no está disponible.». Este código es
  transitorio: al cerrar la Fase 2 ninguna operación puede responderlo.
- **FR-011**: `/graphql` MUST rechazar peticiones con tipo de contenido simple sin cabecera propia
  (`csrfPrevention`) y MUST seguir pasando por la verificación anti-CSRF del TP4 (token
  double-submit con sesión y chequeo de `Origin`). `/graphql` no se agrega a las rutas exentas.
- **FR-012**: Las mutaciones `resetear` y `sembrar` MUST existir solo con `NODE_ENV=test`.
- **FR-013**: `GET /api/salud`, la subida de imágenes del panel y todas las rutas REST del TP4 MUST
  seguir funcionando sin cambios.
- **FR-014**: Los tests MUST contar con una utilidad para ejecutar operaciones con un contexto de
  anónimo, cliente, barista o admin sin pasar por HTTP.
- **FR-015**: Todo mensaje de error MUST estar en castellano, ser apto para mostrarse al cliente y no
  reflejar la entrada del usuario.

### Contrato (SDL de referencia del enunciado)

```graphql
enum TipoProducto { EXPRESO FILTRADO PASTELERIA }
enum EstadoPedido { PENDIENTE EN_PREPARACION LISTO ENTREGADO CANCELADO }
enum Rol { ADMIN BARISTA MOZO CLIENTE }

type Variedad { nombre: String!  descripcion: String! }

type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad
  precio: Int!            # resultado de calcularPrecio(), en pesos
}

type ItemPedido { producto: Producto!  cantidad: Int!  subtotal: Int! }

type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!
}

type Pedido {
  id: ID!
  mesa: Mesa              # null = para retirar en la barra
  estado: EstadoPedido!
  items: [ItemPedido!]!
  total: Int!
  creadoEn: String!       # ISO 8601
}

type Resena { id: ID!  autor: String!  texto: String!  puntaje: Int!  creadaEn: String! }
type Usuario { id: ID!  usuario: String!  rol: Rol! }
type ReporteOrigen { origen: String!  unidades: Int!  facturado: Int! }

input FiltroProductos { tipo: TipoProducto  origen: String  texto: String  precioMax: Int }
input ItemPedidoInput { productoId: ID!  cantidad: Int! }
input NuevoPedidoInput { mesaId: Int  items: [ItemPedidoInput!]! }

type Query {
  productos(filtro: FiltroProductos, limit: Int, offset: Int): [Producto!]!
  producto(id: ID!): Producto
  pedido(id: ID!): Pedido
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!   # BARISTA, MOZO, ADMIN
  resenas(limit: Int, offset: Int): [Resena!]!
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!    # ADMIN
  usuarios(limit: Int, offset: Int): [Usuario!]!                                   # ADMIN
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  crearPedido(input: NuevoPedidoInput!): Pedido!
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!         # BARISTA, ADMIN
  crearResena(texto: String!, puntaje: Int!): Resena!                  # usuario logueado
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!                      # ADMIN
  probarConexion(host: String!): Boolean!                              # ADMIN
}
```

Extensión que existe **solo** con `NODE_ENV=test`:

```graphql
extend type Mutation {
  resetear: Boolean!
  sembrar: Boolean!
}
```

> El argumento `limit` para paginar listas (falla 28) no se agrega en esta spec: lo agrega la spec
> 014 cuando define el límite de costo.

### Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Operación que exige sesión, sin sesión | `UNAUTHENTICATED` | «Necesitás iniciar sesión.» | CA-8 |
| Operación que exige un rol que el usuario no tiene | `FORBIDDEN` | «No tenés permisos para esta operación.» | CA-9 |
| Error esperado de cualquiera de los cinco códigos | El mismo código | El mensaje original | CA-11 |
| Error inesperado (excepción, SQL, bug) | `INTERNAL_SERVER_ERROR` | «Error interno del servidor.» | CA-12 |
| Operación del contrato aún sin implementar | `NOT_IMPLEMENTED` (transitorio) | «Esta operación todavía no está disponible.» | CA-14 |
| Campo u operación inexistente | `GRAPHQL_VALIDATION_FAILED` | Mensaje de validación | CA-4, CA-21 |
| Mutación por `GET` | Error de petición (HTTP 4xx) | — | CA-3 |
| `POST` con contenido simple sin cabecera propia | Error de petición (HTTP 400) | — | CA-15 |
| `POST` con sesión sin token anti-CSRF del TP4 | HTTP 403 (middleware del TP4, formato REST `{ error }`) | «Token anti-CSRF inválido o ausente.» | CA-16 |
| `POST` con `Origin` de otro sitio | HTTP 403 (middleware del TP4, formato REST `{ error }`) | «Origen de la petición no permitido.» | CA-18 |

### Riesgos de seguridad

- **Falla 8 (CSRF)**: un nuevo endpoint que cambia estado podría quedar fuera de la protección del
  TP4. Mitigación: `csrfPrevention` de Apollo + `verificarCsrf` del TP4 sin exención + cookie
  `SameSite=lax` (CA-15 a CA-18).
- **Fallas 21–22 (exposición de información)**: los errores de GraphQL incluyen por defecto
  `stacktrace` en desarrollo y pueden llevar SQL en el mensaje. Mitigación: `formatError` que solo deja
  pasar errores esperados y nunca incluye stack (CA-12, CA-13). No se agrega ninguna query de
  diagnóstico.
- **Fallas 18–19 (autorización)**: el control de roles vive en el servidor y se reutiliza en cada
  resolver (CA-8 a CA-10); nunca se confía en el front.
- **Fallas 5–7 (XSS)**: los mensajes de error son fijos y no reflejan la entrada (FR-015).
- **Datos de test en producción**: `resetear` permitiría borrar todos los pedidos. Mitigación: solo
  existe con `NODE_ENV=test` (CA-21).

### Entidades clave

- **Contexto de la petición**: usuario de la sesión (o ninguno) y loaders (vacíos en esta spec).
- **Usuario de sesión**: `id`, nombre de usuario y rol; se expone como `Usuario` con el rol en
  mayúsculas (`admin` → `ADMIN`).
- **Error esperado**: mensaje en castellano + código estable de la tabla de errores.

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: El 100 % de los tipos, enums, inputs y operaciones del contrato de referencia están
  publicados con el mismo nombre y nulabilidad.
- **SC-002**: El 0 % de las respuestas de error contiene stack trace, SQL o rutas internas, en las
  pruebas de errores esperados e inesperados.
- **SC-003**: Los 4 perfiles (anónimo, cliente, barista, admin) obtienen la identidad correcta al
  consultar quién es el usuario actual.
- **SC-004**: Las 3 baterías existentes (funcional, seguridad y checklist) siguen en verde sin
  modificar ninguno de sus tests.
- **SC-005**: Las operaciones de preparación de datos de test existen en el 0 % de los entornos que no
  son de test.
- **SC-006**: Cada criterio CA-1 a CA-24 está cubierto por al menos un test cuyo nombre empieza con
  su identificador.

## Supuestos

- Se reutiliza la sesión con cookie del TP4 (`sid`, almacén en memoria) y su token anti-CSRF; no se
  cambia el mecanismo de login en esta spec (lo hace la spec 008).
- Los nombres del contrato siguen al pie de la letra el SDL de referencia del enunciado; las
  diferencias con la base actual (por ejemplo, `tipo` en minúscula o la tabla `mesas` inexistente) se
  resuelven en las specs 002–010, no acá.
- El código `NOT_IMPLEMENTED` fue transitorio y se retiró al cerrar la Fase 2 (spec 006).
- Mientras dure la migración conviven REST y GraphQL; las rutas REST se eliminan al cerrar la Fase 2.
- El renombre de la subida de imágenes a `POST /api/admin/imagenes` queda para la spec del front de
  administración (021).
- Fuera de alcance: resolvers de dominio (002–010), DataLoader (010), límites de profundidad, costo,
  alias, batching y tamaño, introspección y sugerencias (011–018).
