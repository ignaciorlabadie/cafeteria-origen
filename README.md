# ☕ Cafetería Origen — proyecto didáctico de Ciberseguridad

> Sitio web + API de una cafetería de especialidad **deliberadamente vulnerable**,
> para el práctico de **Redes y Seguridad (Programación IV)**.
>
> La historia es la de **Valentina**, que abrió una cafetería de especialidad y
> necesita ordenar los pedidos que hoy anota en un cuaderno.

El proyecto **funciona**: la web anda, la API responde, los pedidos se calculan
y los tests pasan. Sobre esa base hay **fallas de seguridad reales** (OWASP Top 10)
que los alumnos tienen que encontrar, observar, explicar y corregir.

---

## 1. Levantar el proyecto

Requisitos: **Docker Desktop** (o Docker Engine + Compose v2).

```bash
cd cafeteria-origen
docker compose up -d --build
```

> **Si ya tenías la base de una versión anterior** (por ejemplo, antes de la spec 004):
> `docker compose down -v` y volvé a levantar. Los scripts de `docker/initdb/` solo se
> ejecutan con el volumen vacío, y la 004 agrega la tabla `mesas` y `pedidos.mesa_id`.


| Qué | Dónde |
|---|---|
| Sitio web | http://localhost:8080 |
| Panel de administración | http://localhost:8080/admin.html |
| API | http://localhost:8080/api |
| Healthcheck | http://localhost:8080/api/salud |

> **Si el puerto 8080 está ocupado** (es muy común en máquinas con varios
> proyectos): `export APP_PORT=8090` (Linux/macOS) o `$env:APP_PORT=8090`
> (PowerShell) antes de `docker compose up -d`.

Otros comandos:

```bash
docker compose ps              # estado de los contenedores
docker compose logs -f app     # logs de la aplicación
docker compose restart app     # reiniciar tras editar código
docker compose down            # bajar los contenedores
docker compose down -v         # bajar TODO y borrar la base (volumen)
```

### Editar código

El código está **montado desde el host** (`./src`, `./tests`, `./scripts`), así que
se edita con el IDE y el contenedor toma los cambios al reiniciar:

```bash
docker compose restart app
```

### Correr los tests

Hay **dos baterías**, y conviene entender la diferencia:

| Comando | Qué mide | Al empezar | Al terminar |
|---|---|---|---|
| `npm test` | **Funcional**: el negocio (catálogo, pedidos, login, reportes, GraphQL) | ✔ en verde | ✔ en verde |
| `npm run test:seguridad` | **Seguridad**: comprueba que las fallas estén corregidas | ✘ en rojo | ✔ en verde |
| `npm run test:e2e` | **E2E (Playwright)**: recorridos contra la API real sin Docker | — | ✔ en verde |
| `npm run test:e2e:menu-mesa` | **E2E menú de mesa**: contra el servidor E2E de la raíz | — | ✔ en verde |
| `npm run test:todo` | Las dos juntas | — | — |

```bash
npm test                              # tests funcionales (sin Docker, PGlite)
npm run test:seguridad                # batería de seguridad
npm run test:e2e                      # E2E con Playwright (levanta el servidor E2E)
npm run test:e2e:menu-mesa            # E2E del menú de mesa React
npm run test:todo                     # todo junto
```

> **La batería funcional** describe el comportamiento del negocio. Debe quedar
> **en verde antes de las correcciones y en verde después** (los helpers ya
> buscan el token anti-CSRF si existe, así que el token no los rompe).
>
> **La batería de seguridad** (`tests/seguridad*.test.ts`) es la que comprueba que
> las vulnerabilidades estén **solucionadas**: al principio falla casi entera,
> porque el proyecto es vulnerable a propósito. Cada test que falla dice **qué
> corregir y en qué archivo**. Es la **rúbrica automática** del práctico.

### Correr la checklist de seguridad

```bash
docker compose exec app npm run check:security
```

Devuelve **1** mientras queden controles críticos sin cubrir. Es el **análisis
estático** que complementa a la batería: mira el código, no ejecuta ataques.
El objetivo es que termine en `✔` sin que se rompan los tests.

---

### Tests E2E (Playwright)

Los E2E corren **sin Docker**: Playwright levanta el servidor real de la app
(`src/app.ts`, el mismo Express con `/graphql`) con `NODE_ENV=test` y una base
PGlite en memoria creada desde `docker/initdb/01-esquema.sql`, igual que
`npm test`. Antes de cada test se ejecutan `resetear` y `sembrar` por
`POST /graphql`, con el token CSRF del TP4.

Requisito previo: instalar el navegador de Playwright una sola vez:

```bash
npx playwright install chromium
```

Luego:

```bash
npm run test:e2e            # recorridos de la raíz (cliente + barista + 019 + 020)
npm run test:e2e:menu-mesa  # menú de mesa React (023)
```

Los recorridos de la raíz cubren:

- **Entorno reproducible**: `/api/salud` responde 200, cada test arranca con
  la base limpia, el servidor se niega a arrancar si `NODE_ENV !== test`.
- **Cliente envía un pedido**: agrega productos al carrito, escribe la mesa,
  envía, ve el feedback con el total y el carrito queda vacío. Verifica que
  hay exactamente un `POST /graphql` con `CrearPedido` y los valores en
  `variables`, y que el catálogo llega en un `POST /graphql` sin `gramosCafe`.
- **Barista ve la cola y la pasa a LISTO**: desde otro contexto de navegador,
  inicia sesión, abre `/barra.html`, ve el pedido, avanza su estado y verifica
  que `pedido(id)` responde `LISTO`.
- **Tests heredados de la 019**: mesa inexistente, login con el mismo mensaje
  para usuario o contraseña, reseña con HTML se ve como texto literal.
- **Tests heredados de la 020**: anónimo y cliente no ven la cola, el mozo ve
  la cola sin botones de avance, transición inválida muestra `BAD_USER_INPUT`,
  refresco cada 10 s.

Los tests E2E del menú de mesa (023) corren contra el mismo servidor E2E de
la raíz, con `resetear` y `sembrar` por `POST /graphql`.

---

## 2. Usuarios de prueba

| Usuario | Contraseña | Rol | Qué sirve para |
|---|---|---|---|
| `admin` | `admin` | admin | Credencial **por defecto** (falla de configuración) |
| `valentina` | `origen2024` | admin | La dueña del negocio |
| `barista` | `cafe123` | barista | Usuario legítimo no administrador |
| `mozo` | `mozo123` | mozo | Personal de sala |
| `cliente` | `cliente` | cliente | Para probar la **escalada de privilegios** |

Las contraseñas están en **texto plano** en la base (falla intencional).

---

## 3. Estructura

```
cafeteria-origen/
├── docker-compose.yml          # app + base de datos, red propia (10.89.0.0/24)
├── Dockerfile
├── tsconfig.json               # configuración de TypeScript
├── docker/initdb/              # esquema SQL + usuario de mínimos privilegios
├── src/
│   ├── server.ts               # arranque
│   ├── app.ts                  # Express, middlewares, rutas
│   ├── config.ts               # configuración  ← secretos hardcodeados (falla)
│   ├── db.ts                   # pool de PostgreSQL
│   ├── catalogo.ts             # catálogo y cálculo de precios
│   ├── inicializar.ts          # carga inicial de datos
│   ├── tipos.ts                # tipos compartidos (filas de la base, sesión)
│   ├── middleware/             # sesión, auth, errores
│   ├── services/               # lógica de negocio
│   ├── graphql/                # esquema, resolvers, seguridad, contexto, loaders
│   ├── routes/
│   │   └── admin.routes.ts     # única ruta REST que queda: POST /api/admin/imagenes
│   └── public/                 # el sitio web (HTML + CSS + JS)
├── scripts/
│   ├── servidor-e2e.ts         # servidor E2E (NODE_ENV=test, PGlite en memoria)
│   └── check-security.ts       # checklist de seguridad (npm run check:security)
├── e2e/                        # tests E2E con Playwright (npm run test:e2e)
│   ├── credenciales.ts
│   ├── helpers.ts
│   ├── entorno.spec.ts         # CA-1 a CA-3
│   ├── pedido-cliente.spec.ts  # CA-4 a CA-6, 019 CA-12
│   ├── sitio.spec.ts           # 019 CA-11, CA-13, CA-14
│   └── barra.spec.ts           # CA-7, CA-8, 020 CA-3 a CA-8 (fixme hasta la 020)
├── menu-mesa/                  # menú de mesa React (023)
│   ├── e2e/
│   │   ├── helpers.ts
│   │   ├── menu.spec.ts
│   │   ├── mobile.spec.ts
│   │   ├── pedido.spec.ts
│   │   └── peticiones.spec.ts  # CA-10
│   └── playwright.config.ts
├── tests/                      # tests funcionales (npm test)
│   ├── seguridad.test.ts            # batería de seguridad (npm run test:seguridad)
│   ├── seguridad-login.test.ts      # (aislada: usa el rate limiter)
│   └── seguridad-fuerza-bruta.test.ts
└── specs/                      # especificaciones SDD (una por funcionalidad)
```

---

## 4. API

| Método | Ruta | Descripción |
|---|---|---|
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/graphql` | Toda la API GraphQL: consultas y mutaciones con operaciones con nombre y valores en `variables` |
| GET | `/api/salud` | Healthcheck (Docker) |
| GET | `/api/csrf-token` | Token anti-CSRF del TP4 (double-submit) |
| POST | `/api/admin/imagenes` | Subida de imágenes del panel (única ruta REST que queda) |

### Reglas de negocio

`total de un pedido = Σ (calcularPrecio(producto) × cantidad)`
`calcularPrecio = gramos × precioPorGramo + precioBase`

Precio por gramo: Brasil 140 · Colombia 180 · Etiopía 240.
Precio base: espresso 2500 · filtrado 3200 · muffin 2500 · torta 4200.

El catálogo son **20 productos**: 9 espressos + 9 filtrados + 2 de pastelería.

---

## 5. Las fallas que hay que encontrar

Están alineadas con las planillas de seguridad del apunte y con OWASP Top 10.
La tabla es un resumen; el **inventario detallado con archivo y línea** está en
[`VULNERABILIDADES.md`](VULNERABILIDADES.md).

| # | Falla | Dónde | Control del checklist |
|---|---|---|---|
| 1 | **Inyección SQL** en el login | `services/usuarios.service.ts` | SQLI-01/02 |
| 2 | **Inyección SQL** en los filtros del catálogo | `services/catalogo.service.ts` | SQLI-01/02 |
| 3 | **Inyección SQL** en el filtro por mesa | `services/pedidos.service.ts` | SQLI-01/02 |
| 4 | **Inyección SQL** en el reporte por origen | `services/reportes.service.ts` | SQLI-01/02 |
| 5 | **XSS reflejado** en el buscador y en los mensajes de error | `public/js/app.js`, `routes/` | XSS-01/02 |
| 6 | **XSS almacenado** en las reseñas | `public/js/app.js` | XSS-01/02 |
| 7 | **XSS de DOM** en el panel | `public/js/admin.js` | XSS-01 |
| 8 | **CSRF** en todos los formularios que cambian estado | `routes/` | CSRF-01/02 |
| 9 | **Validación débil**: cantidades negativas, sin límites | `services/pedidos.service.ts` | VAL-01/02/03 |
| 10 | **Subida de archivos sin restricciones** (ni extensión, ni MIME, ni tamaño) | `routes/admin.routes.ts` | VAL-04/05 |
| 11 | **Contraseñas en texto plano** | `services/usuarios.service.ts`, `inicializar.ts` | AUTH-01/02/03 |
| 12 | **Sin protección contra fuerza bruta** | `routes/auth.routes.ts` | AUTH-04 |
| 13 | **Cookie de sesión sin HttpOnly/Secure/SameSite** | `middleware/sesion.ts` | AUTH-05/06 |
| 14 | **ID de sesión predecible** (contador) | `middleware/sesion.ts` | AUTH-07/08 |
| 15 | **Sesiones que nunca expiran** | `middleware/sesion.ts` | AUTH-09/10 |
| 16 | **Logout que no invalida la sesión en el servidor** | `routes/auth.routes.ts` | AUTH-11 |
| 17 | **Enumeración de usuarios** en el login | `routes/auth.routes.ts` | AUTH-12 |
| 18 | **Autorización ausente**: cualquier usuario entra al panel | `routes/admin.routes.ts` | AUTH-14 |
| 19 | **Escalada de privilegios**: cualquiera se cambia el rol a admin | `routes/admin.routes.ts` | AUTH-15 |
| 20 | **Inyección de comandos** en "probar conexión" | `routes/admin.routes.ts` | CMD-01/02/03 |
| 21 | **Exposición de secretos** por `/api/_diagnostico` | `routes/debug.routes.ts` | CFG-03/04 |
| 22 | **Stack traces al cliente** | `middleware/errores.ts` | VAL-06 |
| 23 | **Sin cabeceras de seguridad** (helmet, CSP) | `app.ts` | XSS-03 / CFG-01 |
| 24 | **Base de datos sin contraseña y con el superusuario** | `docker-compose.yml` | SQLI-03/05 |

Los detalle de cada falla, cómo observarlas **sin automatizar** y cómo
corregirlas están en:

- **[`VULNERABILIDADES.md`](VULNERABILIDADES.md)** — **catálogo completo** con la
  ubicación exacta (archivo y línea) de las 28 fallas, por qué ocurre cada una,
  cómo se observa a mano y qué control del checklist cubre.
- **[`GUIA-PRACTICA.md`](GUIA-PRACTICA.md)** — para los alumnos.


Cada falla de la tabla tiene además **un test que la detecta** en
`npm run test:seguridad`. El mapeo falla → test está en
[`VULNERABILIDADES.md`](VULNERABILIDADES.md) (columna *Test que la detecta*).

---

## 6. Reglas de la práctica

El apunte es explícito: **se observa y se defiende, no se automatiza**.

- Todo se hace **contra la instalación local** (`localhost`). Nunca contra sistemas ajenos.
- **No se escriben scripts que automatiquen ataques** (ni de fuerza bruta, ni de CSRF).
  La observación es manual, desde la interfaz.
- Cada práctica va acompañada de una **reflexión**: ¿qué habría que cambiar en un
  proyecto real para que esto no pasara?

---

## 7. Entregables del alumno

Copiar el link del repositorio en [`Documento de Google Sheet`](https://docs.google.com/spreadsheets/d/1pDqMmQXn5BgECrv8xF_jXD2uE_Iyz9xq38HmnOxnvBU/edit?gid=0#gid=0)
