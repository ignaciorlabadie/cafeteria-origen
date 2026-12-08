# Especificación: 020 · Cola de la barra (`barra.html`)

**Rama**: `feature/020-barra`

**Creada**: 2026-12-08

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Juan

**Depende de**: 019 (`consultar(operacion, variables)` y envío del token CSRF), 006 (`pedidos`,
`cambiarEstadoPedido`) y 010 (sin N+1 al traer ítems y productos). **La usan**: 022 (E2E).

**Entrada**: el personal abre `barra.html` y ve, en **una sola operación** GraphQL, los pedidos
`PENDIENTE` y `EN_PREPARACION` con su mesa y sus ítems. Cada pedido tiene un botón para avanzar su
estado. La lista se refresca cada 10 segundos.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Ver la cola (Prioridad: P1)

**Prueba independiente**: pedir `GET /barra.html` y `GET /js/barra.js` al servidor.

**Criterios de aceptación**:

- **CA-1**: **Dado** el servidor, **cuando** se pide `GET /barra.html`, **entonces** responde 200, el
  HTML carga `/js/graphql.js` **antes** que `/js/barra.js`, tiene los contenedores `#cola` y
  `#barra-feedback`, y no usa `<script>` inline (CSP de la 001).
- **CA-2**: **Dado** `/js/barra.js`, **cuando** se inspecciona, **entonces** define la operación con
  nombre `ColaBarra` con dos campos alias, `pendientes: pedidos(estado: PENDIENTE)` y
  `enPreparacion: pedidos(estado: EN_PREPARACION)`, y pide **solo** `id`, `estado`, `creadoEn`,
  `mesa { numero }` e `items { cantidad producto { nombre } }` (no pide `gramosCafe` ni precios).
- **CA-3**: **Dado** un barista, mozo o admin con sesión, **cuando** abre `barra.html`, **entonces**
  la operación `SesionBarra` (`yo { rol }`) confirma el rol y recién ahí se consulta la cola. **Dado**
  un anónimo o un cliente, **entonces** se muestra «Iniciá sesión como barista o mozo» con un enlace a
  `/admin.html` y **no** se consulta la cola.

### Historia 2 · Avanzar el estado de un pedido (Prioridad: P1)

- **CA-4**: **Dado** un mozo, **cuando** abre la cola, **entonces** ve los pedidos pero **sin** botones
  de avance (la mutación es solo BARISTA/ADMIN, 006 CA-12), con la leyenda «Solo barista o admin
  puede avanzar estados».
- **CA-5**: **Dado** un barista y un pedido `PENDIENTE`, **cuando** hace clic en «Empezar», **entonces**
  se ejecuta `cambiarEstadoPedido(id: $id, estado: $estado)` con el `id` (string) y `EN_PREPARACION` en
  **variables**; el botón se deshabilita mientras responde y, al volver, la cola se refresca.
- **CA-6**: **Dado** un pedido `EN_PREPARACION`, **cuando** el barista hace clic en «Listo», **entonces**
  se envía `LISTO` y, al refrescar, el pedido ya **no** aparece (la cola solo muestra `PENDIENTE` y
  `EN_PREPARACION`).
- **CA-7**: **Dado** un pedido que otro barista ya movió, o una sesión que venció, **cuando** el botón
  envía una transición inválida o sin permiso, **entonces** se muestra el `message` (por ejemplo
  `BAD_USER_INPUT` o `FORBIDDEN`) con `textContent` en `#barra-feedback`, la cola anterior **no** se
  borra y se refresca.

### Historia 3 · Refresco automático y seguridad (Prioridad: P1)

- **CA-8**: **Dado** `barra.html` abierto, **cuando** pasan 10 segundos, **entonces** se repite la
  operación `ColaBarra`; si la anterior todavía no terminó, **no** se lanza otra (bandera `cargando`).
  Si `consultar` rechaza (red o `errors`), se muestra `error.message` con `textContent` y se conserva
  la última cola visible.
- **CA-9**: **Dado** `/js/barra.js`, **cuando** se inspecciona, **entonces** **no** contiene `fetch(`
  ni `innerHTML`; solo llama a `consultar(...)`, inserta los datos con `textContent`/`createElement`
  y el texto de las operaciones es constante (los valores del usuario viajan solo en `variables`).

### Casos borde

- Pedido sin mesa (para retirar): `mesa` es `null` → se muestra «Para retirar».
- Lista vacía → «No hay pedidos en la cola.»
- Nombre de producto con `<`, `&` o comillas → se ve como texto (no se interpreta).
- Pestaña oculta: pausar el polling es opcional; no cambia los CA.

## Requisitos *(obligatorio)*

- **FR-001**: La cola MUST resolverse en **una** operación GraphQL (`ColaBarra` con dos alias), no en
  dos peticiones.
- **FR-002**: Solo se piden los campos que se muestran (sin `gramosCafe` ni precios).
- **FR-003**: Operaciones con nombre definidas como constantes; `id` y `estado` MUST ir en
  `variables`, nunca interpolados.
- **FR-004**: El refresco MUST ser cada 10 s y no solaparse.
- **FR-005**: Todo dato de la API MUST pintarse con `textContent`/`createElement`, nunca `innerHTML`.
- **FR-006**: El único `fetch` del front MUST ser el de `js/graphql.js` (019); `barra.js` usa
  `consultar`.
- **FR-007**: El token CSRF lo maneja `consultar` (019); `barra.html` no lo toca.
- **FR-008**: Si el rol no es BARISTA, MOZO o ADMIN, MUST NOT consultarse la cola y MUST ofrecerse el
  login.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Query {
  yo: Usuario
  pedidos(mesaId: Int, estado: EstadoPedido): [Pedido!]!          # BARISTA, MOZO, ADMIN
}

type Mutation {
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!   # BARISTA, ADMIN
}

type Pedido { id: ID!  mesa: Mesa  estado: EstadoPedido!  items: [ItemPedido!]!  creadoEn: String! }
type Mesa { numero: Int! }
type ItemPedido { cantidad: Int!  producto: Producto! }
```

## Casos de error

| Situación | `extensions.code` | Qué muestra la barra | CA |
|---|---|---|---|
| Sin sesión o rol no permitido para ver | `UNAUTHENTICATED` / `FORBIDDEN` | aviso con enlace a `/admin.html` | CA-3 |
| Mozo intenta avanzar | `FORBIDDEN` | mensaje con `textContent`; la cola se conserva | CA-4, CA-7 |
| Transición inválida (otro barista la movió) | `BAD_USER_INPUT` | «No se puede pasar…» con `textContent`; refresca | CA-7 |
| Red o `errors` al consultar | — | `error.message` con `textContent`; se conserva la cola | CA-8 |

## Riesgos de seguridad

- **XSS (fallas 5–7)**: los nombres de producto y cualquier mensaje se pintan como texto (CA-9).
- **Inyección GraphQL (falla 1)**: valores solo en `variables`; operaciones constantes (CA-5, CA-9).
- **CSRF (falla 8)**: `consultar` (019) envía `X-CSRF-Token`; sin token el servidor responde 403.
- **Autorización (fallas 18–19, 30)**: aunque la página oculte botones, el servidor exige rol en
  `pedidos`, `Mesa.pedidos` y `cambiarEstadoPedido` (006, 016).
- **Costo/alias (fallas 26, 28)**: dos alias y dos listas por refresco, dentro de los límites de
  012/014; 010 evita N+1 al traer ítems y productos.
- **Polling**: 10 s con bandera `cargando` para no saturar la API.

## Criterios de éxito

- **SC-001**: En DevTools se ve **un** `POST /graphql` por refresco de la cola (queda registrado en
  `REST-VS-GRAPHQL.md`).
- **SC-002**: El recorrido E2E de la 022 «el barista ve la cola y la pasa a LISTO» pasa.
- **SC-003**: `barra.js` no hace `fetch` ni usa `innerHTML` (test estático, CA-9).

## Supuestos

- La 019 expone `window.consultar(operacion, variables)`, que resuelve con `data` y **rechaza** con un
  `Error` cuyo `message` es `errors[0].message` (aunque el HTTP sea 200), y maneja el token CSRF. Si la
  019 define otra forma, la 020 se adapta sin cambiar los CA.
- El login del personal se hace en `admin.html`; la cookie de sesión es del sitio.
- Fuera de alcance: E2E (022), migrar el resto del front (019/021) y cancelar pedidos desde la barra.
