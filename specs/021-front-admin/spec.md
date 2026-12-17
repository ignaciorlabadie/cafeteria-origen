# Especificación: 021 · Panel de administración sobre GraphQL (`admin.html`)

**Rama**: `feature/021-front-admin`

**Creada**: 2026-12-16

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Depende de**: 019 (`consultar` y token CSRF), 006 (`pedidos`, `cambiarEstadoPedido`), 009
(`usuarios`, `cambiarRol`, `reportePorOrigen`, `probarConexion`), 008 (`login`, `logout`, `yo`),
022 (entorno E2E, helpers y `e2e/credenciales.ts`).

**Entrada**: el enunciado pide que el front del TP4, «el sitio y `admin.html`», funcione igual que
antes pero hablando solamente con `/graphql`, con un único módulo cliente
(`public/js/graphql.js`) y ningún otro archivo que haga `fetch`. Hoy `admin.js` sigue con su propio
`fetch` contra rutas REST que ya se borraron (`/api/auth/*`, `/api/pedidos`, `/api/reportes/*`,
`/api/admin/usuarios`…): el panel no puede ni iniciar sesión. La única ruta REST que queda es la
subida de imágenes (`POST /api/admin/imagenes`).

## Alcance: qué se migra y qué se quita

| Función del panel del TP4 | En el TP final |
|---|---|
| Login, logout, sesión al recargar | `login`, `logout`, `yo` |
| Pedidos de todas las mesas y cambio de estado | `pedidos(limit)` y `cambiarEstadoPedido` |
| Catálogo | `productos(limit)`, **solo lectura** |
| KPIs y «ventas por origen» | `reportePorOrigen(desde, hasta)` |
| Usuarios y cambio de rol | `usuarios` y `cambiarRol` |
| Probar conexión con el proveedor | `probarConexion(host)` |
| Subir imagen | sigue por REST (`POST /api/admin/imagenes`), desde `graphql.js` |
| Alta, edición y borrado de productos | **se quita**: el esquema de referencia no tiene esas mutaciones |
| Cambiar mi contraseña | **se quita**: el esquema de referencia no tiene esa mutación |
| Diagnóstico del servidor | **se quita**: fallas 21–22, «no existe ninguna query de diagnóstico» |
| KPIs de ticket promedio y producto más vendido | **se quitan**: no hay campo en el esquema; quedan facturación, unidades y origen más vendido |

Agregar mutaciones para lo que se quita implicaría ampliar el SDL (spec 001) y sumar resolvers,
servicios y tests fuera del esquema del enunciado. Se decidió el 16/12 no hacerlo.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Iniciar sesión en el panel (Prioridad: P1)

**Prueba independiente**: pedir `GET /admin.html` y `GET /js/admin.js` al servidor; E2E con el
servidor de la 022.

**Criterios de aceptación**:

- **CA-1**: **Dado** el servidor, **cuando** se pide `GET /admin.html`, **entonces** responde 200,
  carga `/js/graphql.js` **antes** que `/js/admin.js`, no tiene `<script>` inline y **no** tiene los
  elementos de las funciones quitadas (`#form-producto`, `#form-password`, `#btn-diagnostico`,
  `#salida-diagnostico`).
- **CA-2**: **Dado** `/js/admin.js`, **cuando** se inspecciona, **entonces** **no** contiene `fetch(`,
  `innerHTML`, `/api` ni `${`; llama a `consultar(` y define con nombre las operaciones
  `SesionPanel`, `LoginPanel`, `LogoutPanel`, `PanelAdmin`, `ReportePanel`, `CambiarEstadoPanel`,
  `CambiarRolPanel` y `ProbarConexionPanel`.
- **CA-3**: **Dado** cada operación de `admin.js`, **cuando** se la valida contra
  `src/graphql/schema.graphql`, **entonces** es válida, tiene nombre, **todos** sus argumentos son
  variables (`$…`, ningún literal) y la lista de pedidos **no** pide `items` ni la de productos
  `gramosCafe`.
- **CA-4**: **Dado** el `admin` en `admin.html`, **cuando** inicia sesión, **entonces** ve el panel con
  «Sesión de admin · rol: ADMIN»; al recargar la página la sesión sigue (`yo`); con «Cerrar sesión»
  vuelve al login. Un login fallido muestra en `#login-feedback` el **mismo** mensaje del servidor
  para usuario inexistente y para contraseña incorrecta.
- **CA-5**: **Dado** la `barista`, el `mozo` o un `cliente`, **cuando** inicia sesión en
  `admin.html`, **entonces** no ve el panel sino «El panel es solo para administración.» con un
  enlace «Ir a la barra» (`/barra.html`) y «Cerrar sesión», y **no** se envía `PanelAdmin`.

### Historia 2 · Ver el panel en una sola petición (Prioridad: P1)

- **CA-6**: **Dado** el `admin` con sesión, **cuando** se carga el panel o se pulsa «Actualizar»,
  **entonces** pedidos, catálogo, reporte y usuarios llegan en **un** `POST /graphql`
  (`PanelAdmin`). En la carga del panel no hay ninguna otra petición a `/api`.
- **CA-7**: **Dado** pedidos sembrados por el sitio, **cuando** el `admin` abre «Pedidos», **entonces**
  ve id, mesa («Para retirar» si no tiene), estado, total y fecha; el «Resumen» muestra los últimos 5.

### Historia 3 · Cambiar el estado de un pedido (Prioridad: P1)

- **CA-8**: **Dado** un pedido `PENDIENTE`, **cuando** el `admin` elige `EN_PREPARACION` en su
  selector, **entonces** se envía `cambiarEstadoPedido` con `id` y `estado` en **variables** y la
  tabla muestra el estado nuevo.
- **CA-9**: **Dado** un pedido `PENDIENTE`, **cuando** el `admin` elige `LISTO` (transición inválida),
  **entonces** `#pedidos-feedback` muestra el `message` de `BAD_USER_INPUT` con `textContent` y la
  tabla sigue con el pedido en `PENDIENTE`.

### Historia 4 · Catálogo, reportes, usuarios y herramientas (Prioridad: P2)

- **CA-10**: **Dado** el panel, **cuando** el `admin` abre «Productos», **entonces** ve los 20
  productos sembrados con nombre, tipo, origen y precio (el que da la API).
- **CA-11**: **Dado** un pedido de la mesa 4 (2 × Espresso Mediano Colombia y 1 × Muffin), **cuando**
  el `admin` abre «Reportes», **entonces** la tabla muestra la fila de Colombia (2 unidades,
  $ 14.720) y los KPIs suman las filas de `reportePorOrigen` (facturado, unidades, origen con más
  unidades). Con «desde» posterior a «hasta», `#reporte-feedback` muestra el `message` del servidor.
- **CA-12**: **Dado** el `admin`, **cuando** cambia el rol del `mozo` a `BARISTA`, **entonces** se envía
  `cambiarRol` con variables y la tabla muestra `BARISTA`. **Cuando** intenta cambiar su propio rol,
  **entonces** `#usuarios-feedback` muestra «No podés cambiar tu propio rol.» y su rol no cambia.
- **CA-13**: **Dado** el `admin`, **cuando** prueba la conexión con un host fuera de la lista blanca
  (`8.8.8.8; ls`), **entonces** `#salida-conexion` muestra «Host no permitido.» con `textContent`.

### Historia 5 · Subir una imagen por la única ruta REST (Prioridad: P2)

- **CA-14**: **Dado** `graphql.js`, **cuando** se llama a `window.subirImagen(nombre, base64)`,
  **entonces** hace **un** `fetch` a `/api/admin/imagenes` con `POST`, `credentials: 'same-origin'`,
  `Content-Type: application/json`, el cuerpo `{ nombre, contenidoBase64 }` y `X-CSRF-Token` tomado de
  la cookie `csrf`; resuelve con `{ url }`. Si el servidor responde `{ error }`, rechaza con ese
  mensaje y el código según el estado HTTP (400 → `BAD_USER_INPUT`, 401 → `UNAUTHENTICATED`, 403 →
  `FORBIDDEN`); si falla la red, con «Error de conexión con el servidor.».
- **CA-15**: **Dado** el `admin`, **cuando** sube un PNG válido, **entonces** `#upload-feedback`
  muestra «Imagen subida: /uploads/…»; **cuando** sube un `.txt`, **entonces** muestra el mensaje de
  error del servidor y no se sube nada.

### Casos borde

- `?vista=<b>x</b>` en la URL → se muestra como texto en el título (igual que en el TP4).
- Nombres de producto o de usuario con `<`, `&` o comillas → se ven como texto.
- Sesión vencida mientras el panel está abierto → la acción muestra el `message` de
  `UNAUTHENTICATED` en su `*-feedback`.
- Un rol que cambia (CA-12) cierra las sesiones de ese usuario (spec 009); el panel del admin sigue.

## Requisitos *(obligatorio)*

- **FR-001**: `admin.js` MUST hablar con la API solo a través de `consultar` (GraphQL) y de
  `subirImagen` (la ruta REST de imágenes), ambos en `graphql.js`, que sigue siendo el **único**
  archivo del front con `fetch`.
- **FR-002**: Las operaciones MUST ser constantes con nombre y los valores del usuario MUST viajar en
  `variables`.
- **FR-003**: La carga del panel MUST ser **una** operación (`PanelAdmin`) que pide solo los campos que
  se muestran.
- **FR-004**: Todo dato o mensaje MUST pintarse con `textContent`/`createElement`; nunca `innerHTML`.
- **FR-005**: El front MUST NOT validar transiciones ni roles por su cuenta: los ofrece y el servidor
  decide (006, 009); el error se muestra tal cual.
- **FR-006**: Sin cambios en el SDL, en los resolvers ni en los servicios.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Query {
  productos(filtro: FiltroProductos, limit: Int, offset: Int): [Producto!]!
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!   # BARISTA, MOZO, ADMIN
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!                  # ADMIN
  usuarios(limit: Int, offset: Int): [Usuario!]!                                     # ADMIN
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!       # BARISTA, ADMIN
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!                    # ADMIN
  probarConexion(host: String!): Boolean!                            # ADMIN
}
```

Ruta REST que se conserva: `POST /api/admin/imagenes` con `{ nombre, contenidoBase64 }` (solo admin,
CSRF, lista blanca de extensiones, magic number y 2 MB, del TP4).

## Casos de error

| Situación | `extensions.code` / HTTP | Qué muestra el panel | CA |
|---|---|---|---|
| Login fallido | `UNAUTHENTICATED` | mismo `message` en `#login-feedback` | CA-4 |
| Rol que no es admin | — (no se consulta) | «El panel es solo para administración.» | CA-5 |
| Transición inválida | `BAD_USER_INPUT` | `message` en `#pedidos-feedback` | CA-9 |
| Fechas del reporte inválidas | `BAD_USER_INPUT` | `message` en `#reporte-feedback` | CA-11 |
| Cambiar el propio rol | `BAD_USER_INPUT` | «No podés cambiar tu propio rol.» en `#usuarios-feedback` | CA-12 |
| Host fuera de la lista blanca | `BAD_USER_INPUT` | «Host no permitido.» en `#salida-conexion` | CA-13 |
| Archivo que no es imagen | HTTP 400 `{ error }` | el mensaje en `#upload-feedback` | CA-14, CA-15 |
| Sesión vencida | `UNAUTHENTICATED` / HTTP 401 | el mensaje en el feedback de la acción | Casos borde |

## Riesgos de seguridad

- **Inyección GraphQL (falla 1)**: operaciones constantes y argumentos solo como variables; CA-3 lo
  verifica sobre el AST de cada operación.
- **XSS (fallas 5–7)**: todo se pinta como texto (CA-2); el parámetro `?vista=` también.
- **CSRF (falla 8)**: `consultar` y `subirImagen` reenvían la cookie `csrf` en `X-CSRF-Token`.
- **Autorización (fallas 18–19, 30)**: ocultar el panel a quien no es admin es solo comodidad; el
  servidor exige el rol en `usuarios`, `reportePorOrigen`, `cambiarRol`, `probarConexion` y en la
  ruta de imágenes. El propio rol no se cambia (falla 19, spec 009).
- **Inyección de comandos (falla 20)**: el host viaja en variables y lo valida la lista blanca del
  servidor (CA-13).
- **Exposición de información (fallas 21–22)**: se quita el botón de diagnóstico.
- **Costo (falla 28)**: `PanelAdmin` pide listas con `limit` explícito (pedidos 50, productos 100,
  usuarios 50) y queda por debajo del costo máximo.

## Criterios de éxito

- **SC-001**: La carga del panel después del login pasa de 10 peticiones REST a **2** `POST /graphql`
  (`SesionPanel` o `LoginPanel`, y `PanelAdmin`); queda medido en `REST-VS-GRAPHQL.md`.
- **SC-002**: `grep "fetch("` sobre `src/public/js` solo encuentra `graphql.js`.
- **SC-003**: `npm test` (CA-1 a CA-3, CA-14) y `npm run test:e2e` (CA-4 a CA-13, CA-15) en verde.

## Supuestos

- `admin.html` sigue siendo la puerta de entrada del personal (la barra enlaza acá para iniciar
  sesión); por eso CA-5 ofrece el enlace a la barra a quien no es admin.
- Los KPIs suman filas que ya calculó el servidor (`facturado` por origen): no se recalcula ningún
  precio en el front.
- Fuera de alcance: alta, edición y borrado de productos, cambio de contraseña y el menú de mesa (023).
