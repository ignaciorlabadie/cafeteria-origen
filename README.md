# ☕ Cafetería Origen — de REST a GraphQL

> Trabajo práctico final de **Programación IV** (TUP · UTN FRBB).
>
> Migramos la API REST de la cafetería de Valentina (ya asegurada en el TP4) a **GraphQL**,
> conservando las 24 correcciones de seguridad del TP4 y corrigiendo las fallas nuevas **25 a 32**
> propias de GraphQL. Todo el desarrollo siguió **SDD → TDD** con agentes de IA.

| | |
|---|---|
| 🎥 **Video** | **[Ver el video (Google Drive)](https://drive.google.com/file/d/1S55PiJvHwPLAW-3GIN1j7SCp4HA7RlfR/view?usp=sharing)** |
| 📐 **Herramienta SDD** | **Spec-Kit** (en todo el TP) — una spec por funcionalidad en [`specs/`](specs/) |
| 🤖 **Agentes** | Claude Code y OpenCode, con las mismas reglas |
| 📋 **Reglas del agente** | [`AGENTS.md`](AGENTS.md) (y [`CLAUDE.md`](CLAUDE.md), que lo incluye) |
| 🗺️ **Estado del trabajo** | [`ROADMAP.md`](ROADMAP.md) |
| 🔐 **Fallas 25–32** | [`SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md) |
| ⚖️ **Qué ganamos y qué perdimos** | [`REST-VS-GRAPHQL.md`](REST-VS-GRAPHQL.md) |
| 🧠 **Bitácora de IA** | [`USO-DE-IA.md`](USO-DE-IA.md) · sesiones exportadas en [`docs/sesiones/`](docs/sesiones/) |
| 🛡️ **Fallas 1–24 (TP4)** | [`INFORME.md`](INFORME.md) |

**Integrantes:** Ignacio Ramirez Labadie · Ramiro Stallone · Juan Foricher Castellón · Emmanuel Adrián Franco.

---

## Índice

1. [Stack](#1-stack)
2. [Levantar el proyecto](#2-levantar-el-proyecto)
3. [Tests por nivel](#3-tests-por-nivel)
4. [Esquema final](#4-esquema-final)
5. [Ejemplo de cada operación](#5-ejemplo-de-cada-operación)
6. [Errores](#6-errores)
7. [Límites de seguridad GraphQL](#7-límites-de-seguridad-graphql-fallas-2532)
8. [Cómo trabajamos: SDD → TDD con agente](#8-cómo-trabajamos-sdd--tdd-con-agente)
9. [Estructura del repositorio](#9-estructura-del-repositorio)

---

## 1. Stack

- **Node.js 22**, TypeScript (`strict`, sin `any`), Express 4.
- **Apollo Server 4** (`@apollo/server` con `expressMiddleware`) y `graphql` 16, en `POST /graphql`.
- **PostgreSQL 16** en Docker; **PGlite** en memoria para los tests (no hace falta Docker para testear).
- **Zod** (validación de entrada), **DataLoader** (sin N+1), **GraphQL Code Generator** (tipos desde el SDL).
- Tests: **Vitest**, **Supertest**, **Playwright**.

---

## 2. Levantar el proyecto

### Con Docker (app + base de datos)

Requisito: Docker Desktop (o Docker Engine + Compose v2).

```bash
docker compose up -d --build
```

| Qué | Dónde |
|---|---|
| Sitio web (menú, pedidos, reseñas) | http://localhost:8080 |
| Panel de administración | http://localhost:8080/admin.html |
| API GraphQL | `POST` http://localhost:8080/graphql |
| Healthcheck | http://localhost:8080/api/salud |

> **Puerto 8080 ocupado:** `export APP_PORT=8090` (Linux/macOS) o `$env:APP_PORT=8090` (PowerShell)
> antes de `docker compose up -d`.
>
> **Base de una versión anterior:** `docker compose down -v` y volver a levantar. Los scripts de
> `docker/initdb/` solo corren con el volumen vacío.

```bash
docker compose ps              # estado de los contenedores
docker compose logs -f app     # logs de la aplicación
docker compose restart app     # reiniciar tras editar código (src/ está montado desde el host)
docker compose down -v         # bajar todo y borrar la base
```

### Docker levanta en modo desarrollo (fallas 25 y 31)

`docker-compose.yml` corre la app con `NODE_ENV=development`, igual que en el TP4. **En ese modo la
introspección y las sugerencias de Apollo están abiertas a propósito**, para poder explorar el esquema
mientras se desarrolla. Las correcciones de las fallas 25 (introspección) y 31 (sugerencias) se
activan con `NODE_ENV=production`, como pide el enunciado.

Para verificarlo sin tocar `docker-compose.yml`, se levanta una segunda instancia en producción en el
puerto 8081, contra la misma base. En producción la app exige `SESSION_SECRET` y no arranca sin él:

```bash
docker compose run -d --rm --name origen_prod -p 8081:3000 \
  -e NODE_ENV=production -e SESSION_SECRET=un-secreto-largo-de-prueba-0123456789abcdef app

# Introspección (falla 25) y sugerencias (falla 31): las dos responden GRAPHQL_VALIDATION_FAILED
curl -s -X POST http://localhost:8081/graphql -H "Content-Type: application/json" \
  -d '{"query":"query Introspeccion { __schema { queryType { name } } }"}'
curl -s -X POST http://localhost:8081/graphql -H "Content-Type: application/json" \
  -d '{"query":"query Sugerencia { productoz { id } }"}'

docker stop origen_prod
```

En `localhost:8080` (desarrollo), la primera consulta devuelve el esquema. Los tests de las dos fallas
(`tests/graphql/seguridad-introspeccion.test.ts` y `seguridad-sugerencias.test.ts`, en
`npm run test:seguridad`) fijan el entorno de producción sin necesitar Docker, y la 017 CA-9 comprueba
que fuera de producción se conserva el «Did you mean…?».

### Sin Docker (solo para desarrollar y testear)

```bash
npm ci
npm run codegen      # genera src/graphql/generated/ desde schema.graphql
npm run typecheck
```

### Usuarios de prueba

Las contraseñas se guardan **hasheadas con bcrypt**; estos valores de demostración se inyectan por
variables de entorno en `docker-compose.yml` (`SEED_*_PASSWORD`). Si una variable no está definida, la
semilla genera una contraseña aleatoria y la muestra en el log de arranque.

| Usuario | Contraseña | Rol |
|---|---|---|
| `valentina` | `origen2024` | `ADMIN` |
| `admin` | `admin` | `ADMIN` |
| `barista` | `cafe123` | `BARISTA` |
| `mozo` | `mozo123` | `MOZO` |
| `cliente` | `cliente` | `CLIENTE` |

---

## 3. Tests por nivel

Ninguna batería de Vitest necesita Docker: cada una crea una base **PGlite en memoria** desde
`docker/initdb/01-esquema.sql`.

| Nivel | Comando | Qué cubre |
|---|---|---|
| Unitarios + integración GraphQL | `npm test` | Reglas de negocio (`calcularPrecio()`, máquina de estados), cada query/mutation con `executeOperation`, errores con `extensions.code`, sesión por HTTP, DataLoader (cuenta las consultas SQL) y el cliente del front |
| Seguridad | `npm run test:seguridad` | Batería del TP4 migrada a `/graphql` (fallas 1–24) + fallas 25–32 (introspección, alias, profundidad, costo, batching, sugerencias, tamaño) |
| Análisis estático | `npm run check:security` | Checklist sobre el código: sale con 1 si falta algún control crítico |
| E2E (Playwright) | `npm run test:e2e` | Recorridos en el navegador contra el servidor real (`NODE_ENV=test`, PGlite): cliente arma y envía un pedido, la barista lo pasa a `LISTO`, login, reseñas, barra y panel de administración |
| E2E menú de mesa | `npm run test:e2e:menu-mesa` | Menú de mesa React (`menu-mesa/`) contra el mismo servidor E2E |
| Todo Vitest | `npm run test:todo` | Todas las baterías de Vitest juntas |

```bash
npm test
npm run test:seguridad
npm run check:security
npx playwright install chromium   # una sola vez, antes del primer E2E
npm run test:e2e
npm run test:e2e:menu-mesa
```

Cada test nombra el criterio de aceptación que cubre, por ejemplo
`CA-3: rechaza cantidad 0 con BAD_USER_INPUT`, así que se puede ir de la spec al test y del test a la spec.

El **CI** (`.github/workflows/`) corre en cada PR a `dev` y `main`: codegen sin diferencias,
typecheck, `npm test`, `npm run test:seguridad` y `npm run check:security`.

---

## 4. Esquema final

Fuente única de verdad: [`src/graphql/schema.graphql`](src/graphql/schema.graphql). Los tipos de
TypeScript se generan desde ahí con `npm run codegen` (no se editan a mano).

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

### Reglas de negocio

- `precio = gramosCafe × precioPorGramo(origen) + precioBase(tipo)`, calculado **solo** en `calcularPrecio()` (`src/catalogo.ts`).
  Por gramo: Brasil 140 · Colombia 180 · Etiopía 240. Base: expreso 2500 · filtrado 3200 · muffin 2500 · torta 4200.
- `subtotal = precio × cantidad` y `total = Σ subtotal`: los calcula la API, nunca el front.
- Un pedido tiene entre 1 y 20 ítems, cada uno con cantidad entre 1 y 20, y nace `PENDIENTE`.
- Estados: `PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO`; `CANCELADO` solo desde `PENDIENTE`.
- Las reseñas exigen sesión, texto de 1 a 500 caracteres y puntaje de 1 a 5; el autor sale de la sesión.
- Un admin no puede cambiarse el rol a sí mismo.

---

## 5. Ejemplo de cada operación

Todas las operaciones van por `POST /graphql`, **con nombre** y con los valores del usuario **en
`variables`** (nunca interpolados en el texto de la consulta). Ejemplo con `curl` de una consulta anónima:

```bash
curl -s http://localhost:8080/graphql \
  -H 'Content-Type: application/json' \
  -d '{"query":"query Menu($filtro: FiltroProductos) { productos(filtro: $filtro, limit: 5) { nombre precio } }","variables":{"filtro":{"tipo":"EXPRESO"}}}'
```

> **Con sesión** (todo lo que necesita rol): la sesión viaja en una cookie `HttpOnly`, y las
> peticiones que cambian estado deben reenviar el token anti-CSRF del TP4 (cookie `csrf` →
> cabecera `X-CSRF-Token`). El front lo hace solo en [`src/public/js/graphql.js`](src/public/js/graphql.js).

### Queries

**`productos`** — catálogo con filtros y paginación (público).

```graphql
query Catalogo($filtro: FiltroProductos, $limit: Int) {
  productos(filtro: $filtro, limit: $limit) { id nombre tipo tamanio precio variedad { nombre } }
}
```
```json
{ "filtro": { "origen": "Colombia", "precioMax": 8000 }, "limit": 10 }
```

**`producto`** — un producto por id; devuelve `null` si no existe (público).

```graphql
query DetalleProducto($id: ID!) {
  producto(id: $id) { nombre gramosCafe precio variedad { nombre descripcion } }
}
```
```json
{ "id": "1" }
```

**`pedido`** — seguimiento de un pedido por id (público).

```graphql
query SeguirPedido($id: ID!) {
  pedido(id: $id) { id estado total mesa { numero } items { cantidad subtotal producto { nombre } } }
}
```
```json
{ "id": "1" }
```

**`pedidos`** — cola de la barra (`BARISTA`, `MOZO`, `ADMIN`). Los productos y las mesas se resuelven
con DataLoader: una consulta por tipo, no una por ítem.

```graphql
query ColaBarra($estado: EstadoPedido, $mesaId: Int) {
  pedidos(estado: $estado, mesaId: $mesaId, limit: 20) {
    id estado creadoEn mesa { numero } items { cantidad producto { nombre } }
  }
}
```
```json
{ "estado": "PENDIENTE" }
```

**`resenas`** — reseñas públicas.

```graphql
query Resenas($limit: Int) {
  resenas(limit: $limit) { id autor texto puntaje creadaEn }
}
```
```json
{ "limit": 10 }
```

**`reportePorOrigen`** — unidades y facturación por origen (`ADMIN`).

```graphql
query Reporte($desde: String, $hasta: String) {
  reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado }
}
```
```json
{ "desde": "2026-12-01", "hasta": "2026-12-31" }
```

**`usuarios`** — listado de usuarios (`ADMIN`).

```graphql
query Usuarios { usuarios(limit: 20) { id usuario rol } }
```

**`yo`** — usuario de la sesión, o `null` si no hay sesión.

```graphql
query Sesion { yo { usuario rol } }
```

### Mutations

**`login`** — inicia sesión y setea la cookie. Usuario inexistente y contraseña incorrecta dan el
**mismo** mensaje; los intentos se limitan por intento (también dentro de una misma operación con alias).

```graphql
mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { usuario rol }
}
```
```json
{ "usuario": "barista", "contrasena": "cafe123" }
```

**`logout`** — invalida la sesión en el servidor.

```graphql
mutation Logout { logout }
```

**`crearPedido`** — crea un pedido (público). El total lo calcula la API; `mesaId` es opcional
(sin mesa = para retirar en la barra).

```graphql
mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}
```
```json
{ "input": { "mesaId": 3, "items": [{ "productoId": "1", "cantidad": 2 }, { "productoId": "19", "cantidad": 1 }] } }
```

**`cambiarEstadoPedido`** — avanza un pedido en la máquina de estados (`BARISTA`, `ADMIN`).

```graphql
mutation AvanzarPedido($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}
```
```json
{ "id": "1", "estado": "EN_PREPARACION" }
```

**`crearResena`** — publica una reseña (usuario con sesión). El texto se muestra con `textContent`.

```graphql
mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) { id autor puntaje }
}
```
```json
{ "texto": "El filtrado de Etiopía, un espectáculo.", "puntaje": 5 }
```

**`cambiarRol`** — cambia el rol de otro usuario (`ADMIN`; no sobre sí mismo).

```graphql
mutation CambiarRol($usuarioId: ID!, $rol: Rol!) {
  cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol }
}
```
```json
{ "usuarioId": "4", "rol": "BARISTA" }
```

**`probarConexion`** — comprueba si un host responde (`ADMIN`). El host nunca
llega a un shell (falla 20 del TP4).

```graphql
mutation ProbarConexion($host: String!) { probarConexion(host: $host) }
```
```json
{ "host": "db" }
```

### Lo que queda por REST

| Método | Ruta | Por qué |
|---|---|---|
| `POST` | `/api/admin/imagenes` | Subida de imágenes del panel: JSON `{ nombre, contenidoBase64 }`, solo admin, con CSRF. Subir archivos por GraphQL agrega riesgos (ver `REST-VS-GRAPHQL.md`). En el front la llama `subirImagen` de `js/graphql.js` (spec 021) |
| `GET` | `/api/salud` | Healthcheck de Docker |
| `GET` | `/api/csrf-token` | Token anti-CSRF del TP4 (double-submit) |

---

## 6. Errores

Todos los errores salen con `extensions.code` y un `message` en castellano, apto para el usuario:
sin stack, sin SQL y sin reflejar la entrada. Lo centraliza `formatError` en `src/graphql/seguridad.ts`.

| `extensions.code` | Cuándo |
|---|---|
| `BAD_USER_INPUT` | Validación de Zod (cantidad fuera de rango, texto vacío, transición de estado inválida…) |
| `NOT_FOUND` | El recurso de una mutación no existe (pedido, usuario, producto del pedido) |
| `UNAUTHENTICATED` | Operación que requiere sesión, o login fallido |
| `FORBIDDEN` | Sesión con un rol insuficiente |
| `TOO_MANY_REQUESTS` | Rate limit de login, costo o alias excedidos |
| `INTERNAL_SERVER_ERROR` | Cualquier error inesperado (el detalle queda solo en el log del servidor) |

```json
{
  "errors": [{
    "message": "La cantidad de cada producto debe estar entre 1 y 20.",
    "path": ["crearPedido"],
    "extensions": { "code": "BAD_USER_INPUT" }
  }],
  "data": null
}
```

---

## 7. Límites de seguridad GraphQL (fallas 25–32)

Configurados en [`src/graphql/seguridad.ts`](src/graphql/seguridad.ts) y `src/graphql/servidor.ts`.
El análisis de cada falla (qué es, cómo se observó, cómo se corrigió, qué test la cubre y qué
cambiaría en un proyecto real) está en [`SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md).

| Falla | Límite | Spec |
|---|---|---|
| 25 · Introspección | `introspection: false` y sin landing page con `NODE_ENV=production` | [011](specs/011-introspeccion/spec.md) |
| 26 · Alias | Máximo 10 alias por operación; rate limit de login contado por intento | [012](specs/012-alias-rate/spec.md) |
| 27 · Profundidad | Máximo 6 niveles | [013](specs/013-profundidad/spec.md) |
| 28 · Costo | Costo máximo 10 000 por operación; `limit` máximo 100 (50 por defecto) | [014](specs/014-costo/spec.md) |
| 29 · Batching | Batching de operaciones deshabilitado | [015](specs/015-batching/spec.md) |
| 30 · Autorización por campo | Control de rol en el resolver de cada campo sensible (`Mesa.pedidos`, …) | [016](specs/016-auth-campo/spec.md) |
| 31 · Sugerencias | Sin "Did you mean…" en producción | [017](specs/017-sugerencias/spec.md) |
| 32 · Tamaño | Body máximo de 100 KB en `/graphql` | [018](specs/018-tamano/spec.md) |

---

## 8. Cómo trabajamos: SDD → TDD con agente

- **Herramienta SDD: Spec-Kit**, en todo el TP (`/speckit.specify` → `/speckit.plan` → `/speckit.tasks`).
- **Agentes:** Claude Code y OpenCode, con las mismas reglas de [`AGENTS.md`](AGENTS.md) y los principios de
  [`.specify/memory/constitution.md`](.specify/memory/constitution.md).
- **Spec primero.** Cada funcionalidad tiene su carpeta `specs/NNN-nombre/` con `spec.md` (historias,
  criterios `CA-n` en *Dado / Cuando / Entonces*, SDL, errores), `plan.md` y `tasks.md`. La spec se
  aprueba en un PR **antes** de escribir código.
- **Test en rojo → código en verde**, en commits separados y en este orden:

  ```text
  spec: NNN nombre
  test: NNN nombre (rojo)
  feat: NNN nombre (verde)
  refactor: NNN nombre
  ```

- **El agente no modifica un test para que pase.** Si un test está mal, primero se corrige la spec en
  un commit propio (`spec: NNN corregir CA-n`).
- Una rama `feature/NNN-nombre` por funcionalidad y PR a `dev` revisado por otro integrante. Los
  commits que generó el agente llevan su trailer `Co-Authored-By`.
- Los errores y propuestas inseguras del agente que detectamos están en [`USO-DE-IA.md`](USO-DE-IA.md).

| Specs | Funcionalidad |
|---|---|
| [001](specs/001-esquema-base/) | Esquema base, codegen, contexto, `formatError` |
| [002](specs/002-catalogo/) · [003](specs/003-precio-dominio/) | Catálogo y precio desde `calcularPrecio()` |
| [004](specs/004-crear-pedido/) · [005](specs/005-seguir-pedido/) · [006](specs/006-cola-transiciones/) | Crear, seguir y avanzar pedidos |
| [007](specs/007-resenas/) · [008](specs/008-sesion/) · [009](specs/009-administracion/) | Reseñas, sesión y administración |
| [010](specs/010-dataloader/) | DataLoader (sin N+1) |
| [011](specs/011-introspeccion/) a [018](specs/018-tamano/) | Fallas 25 a 32 |
| [019](specs/019-front-cliente/) · [020](specs/020-barra/) · [021](specs/021-front-admin/) · [022](specs/022-e2e/) | Front GraphQL, barra, panel de administración y E2E |
| [023](specs/023-menu-mesa-graphql/) | Menú de mesa React con GraphQL (opcional) |

---

## 9. Estructura del repositorio

```text
cafeteria-origen/
├── AGENTS.md · CLAUDE.md        # reglas para el agente
├── ROADMAP.md                   # estado del trabajo
├── SEGURIDAD-GRAPHQL.md         # reflexión por falla 25–32
├── REST-VS-GRAPHQL.md           # qué ganamos y qué perdimos
├── USO-DE-IA.md                 # bitácora del agente
├── INFORME.md                   # correcciones de las fallas 1–24 (TP4)
├── docker-compose.yml · Dockerfile
├── docker/initdb/               # esquema SQL + usuario de mínimos privilegios
├── codegen.ts                   # GraphQL Code Generator
├── specs/NNN-nombre/            # spec.md, plan.md, tasks.md
├── docs/sesiones/               # sesiones del agente exportadas
├── src/
│   ├── app.ts · server.ts       # Express, middlewares, arranque
│   ├── catalogo.ts              # calcularPrecio()
│   ├── db.ts                    # query(text, params), siempre parametrizado
│   ├── graphql/
│   │   ├── schema.graphql       # SDL: única fuente de verdad
│   │   ├── resolvers/           # un archivo por tipo
│   │   ├── contexto.ts          # usuario de sesión + loaders
│   │   ├── loaders.ts           # DataLoaders
│   │   ├── seguridad.ts         # profundidad, costo, alias, formatError
│   │   ├── validacion.ts        # esquemas Zod
│   │   └── generated/           # tipos generados (no editar)
│   ├── services/                # lógica de negocio
│   ├── middleware/              # sesión, CSRF, errores
│   ├── routes/admin.routes.ts   # única ruta REST: subida de imágenes
│   └── public/                  # sitio web; único fetch en js/graphql.js
├── tests/                       # Vitest: unit/, graphql/, seguridad*.test.ts
├── e2e/                         # Playwright
├── menu-mesa/                   # menú de mesa React (023)
└── scripts/                     # servidor E2E y check:security
```
