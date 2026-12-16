# Especificación: 022 · Recorridos E2E con Playwright contra la API real

**Rama**: `feature/022-e2e`

**Creada**: 2026-12-12

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Emmanuel

**Depende de**: 001 (`resetear` y `sembrar` con `NODE_ENV=test`), 019 (`graphql.js` y el sitio
migrado), 020 (`barra.html`), 023 (menú de mesa en `menu-mesa/`).

**Entrada**: el enunciado pide «al menos dos recorridos con la API real y reset y seed antes de cada
test: un cliente arma y envía un pedido, y la barista lo ve en la cola y lo pasa a `LISTO`». Hoy el
repo no tiene `npm run test:e2e` ni un entorno donde correrlo. Además, tres specs dejaron sus tests de
navegador para esta:

- **019**: CA-11 a CA-14 (errores sin perder el carrito, confirmación, login de reseñas, reseña con
  HTML). Ver «Excepciones» de `specs/019-front-cliente/spec.md`.
- **020**: CA-3 a CA-8 (sesión, botones por rol, avanzar estado, errores y refresco cada 10 s). Ver
  `specs/020-barra/tasks.md`, T011.
- **023**: T020 (adaptar `menu-mesa/e2e/` a esta API y medir SC-003: un `POST /graphql` por acción).

## Entorno E2E

- `npm run test:e2e` corre **sin Docker**: Playwright levanta el servidor real de la app (`src/app.ts`,
  el mismo Express con `/graphql`) con `NODE_ENV=test` y una base **PGlite en memoria** creada desde
  `docker/initdb/01-esquema.sql`, como `npm test`. Es la API real: los mismos resolvers, servicios,
  sesión con cookie y CSRF; solo cambia el motor de la base.
- Antes de **cada** test se ejecutan `resetear` y `sembrar` por `POST /graphql`, con el token CSRF del
  TP4, igual que lo haría el front.
- Las contraseñas de los usuarios sembrados se fijan por variable de entorno solo para este servidor
  (`SEED_*_PASSWORD`), que nunca corre fuera de `NODE_ENV=test`.
- Los tests corren en serie (un solo worker): comparten una base.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El entorno E2E es reproducible (Prioridad: P1)

Como integrante del grupo, quiero correr los E2E con un solo comando y sin Docker, y que cada test
arranque con los mismos datos, para que un resultado no dependa del test anterior.

**Criterios de aceptación**:

- **CA-1**: **Dado** un clon limpio con `npm ci` y el navegador de Playwright instalado, **cuando** se
  ejecuta `npm run test:e2e`, **entonces** Playwright levanta el servidor con `NODE_ENV=test`,
  `GET /api/salud` responde 200 y la suite corre sin ningún contenedor. Vale en Linux, macOS y
  Windows: el comando del servidor no puede depender de la sintaxis `VAR=valor comando` de sh
  (`NODE_ENV` lo fija el `env` del `webServer`). *(Corregido el 16/12: en Windows el script
  `e2e:servidor` no arrancaba.)*
- **CA-2**: **Dado** un test que creó un pedido, **cuando** empieza el siguiente test, **entonces** la
  cola de la barra está vacía y el catálogo tiene los 20 productos sembrados.
- **CA-3**: **Dado** el script del servidor E2E, **cuando** se lo ejecuta con `NODE_ENV` distinto de
  `test`, **entonces** termina con código 1 y el mensaje «El servidor E2E solo corre con
  NODE_ENV=test.» sin abrir el puerto.

### Historia 2 · Un cliente arma y envía un pedido (Prioridad: P1) — recorrido 1 del enunciado

**Criterios de aceptación**:

- **CA-4**: **Dado** el sitio en `/`, **cuando** el cliente agrega dos veces «Espresso Mediano
  Colombia» y una vez «Muffin de chocolate», escribe la mesa 4 y envía, **entonces**
  `#pedido-feedback` muestra «¡Pedido #N recibido! Total $ 17.220,00. Te atendemos en la mesa 4.»
  (con el formato de moneda `es-AR`, que separa `$` del número con un espacio no separable, U+00A0;
  el test lo acepta como espacio) y el carrito queda vacío (cubre **019 CA-12**).
- **CA-5**: **Dado** el envío de CA-4, **cuando** se observan las peticiones, **entonces** hay
  **exactamente un** `POST /graphql` cuya operación se llama `CrearPedido`, la mesa y los ítems viajan
  en `variables` (`mesaId: 4`, `productoId: "5"` × 2 y `"19"` × 1) y el texto de la operación no
  contiene ninguno de esos valores. El nombre de la operación se lee del texto de la query
  (`mutation CrearPedido(…)`), como lo hacen MSW y los logs: la 019 CA-1 fija que el cuerpo es
  `{ query, variables }`, sin campo `operationName`. *(Corregido el 16/12: antes pedía
  `operationName` en el cuerpo, en contradicción con la 019 CA-1.)*
- **CA-6**: **Dado** la carga del sitio, **cuando** se observan las peticiones, **entonces** el
  catálogo llega en **un** `POST /graphql` (`CatalogoSitio`, leído del texto de la query como en
  CA-5) que no pide `gramosCafe`.

### Historia 3 · La barista ve el pedido y lo pasa a LISTO (Prioridad: P1) — recorrido 2 del enunciado

**Criterios de aceptación**:

- **CA-7**: **Dado** el pedido de CA-4, enviado desde el navegador del cliente, **cuando** la barista,
  en **otro** contexto de navegador, inicia sesión en el formulario del sitio (`#form-login`) y abre
  `/barra.html`, **entonces** ve el pedido #N con «Mesa 4» y sus dos ítems con cantidad y nombre, y la
  cola llegó en **un** `POST /graphql` (`ColaBarra`) (cubre **020 CA-3** para el caso con rol).
- **CA-8**: **Dado** la cola de CA-7, **cuando** la barista hace clic en «Empezar» y después en
  «Listo», **entonces** el pedido pasa a `EN_PREPARACION`, después desaparece de la cola, y
  `pedido(id: N) { estado }` responde `LISTO` (cubre **020 CA-5** y **020 CA-6**).

### Historia 4 · Los tests de navegador de la 019 (Prioridad: P1)

El nombre de cada test empieza con el criterio de origen (`019 CA-11: …`).

- **019 CA-11**: con la mesa 99 (no existe), el pedido se rechaza, `#pedido-feedback` muestra el
  `message` del servidor y el carrito conserva sus ítems; con el carrito vacío no se envía
  `CrearPedido` y se muestra «Agregá al menos un producto.».
- **019 CA-13**: un anónimo ve el login y no el formulario de reseña; al entrar como `cliente` ve
  «Hola, …», el formulario y «Salir»; un login fallido muestra el mismo mensaje para usuario
  inexistente y para contraseña incorrecta.
- **019 CA-14**: la reseña `<b>hola</b>` se ve como texto literal y no hay ningún elemento `<b>` dentro
  de `#lista-resenas`.

(019 CA-12 lo cubre CA-4.)

### Historia 5 · Los tests de navegador de la 020 (Prioridad: P1)

- **020 CA-3**: un anónimo y un `cliente` que abren `/barra.html` ven «Iniciá sesión como barista o
  mozo» con enlace a `/admin.html`, y no se envía ninguna `ColaBarra`.
- **020 CA-4**: el `mozo` ve la cola sin botones de avance y con la leyenda «Solo barista o admin puede
  avanzar estados».
- **020 CA-7**: con la cola abierta, el pedido se mueve a `EN_PREPARACION` por la API (otra sesión de
  barista); al hacer clic en «Empezar» se muestra el `message` de `BAD_USER_INPUT` en
  `#barra-feedback`, la cola no se borra y se refresca.
- **020 CA-8**: con el reloj de Playwright, a los 10 s se envía otra `ColaBarra`; si la anterior
  todavía no respondió, no se envía otra; si la consulta falla, se muestra el mensaje y se conserva la
  última cola.

### Historia 6 · El menú de mesa React contra esta API (Prioridad: P2) — T020 de la 023

- **CA-9**: **Dado** `npm run test:e2e:menu-mesa`, **cuando** corre, **entonces** los tests existentes
  de `menu-mesa/e2e/` (`menu`, `mobile`, `pedido`) pasan contra el servidor E2E de este repo, con
  `resetear` y `sembrar` por `POST /graphql` en lugar de `/__test__/reset` y `/__test__/seed`.
- **CA-10** (023 SC-003): **Dado** el menú de mesa, **cuando** carga y cuando se confirma un pedido,
  **entonces** cada acción hace **exactamente un** `POST /graphql`: la carga, uno con
  `operationName = MenuProductos`, y la confirmación, uno con `CrearPedido` (los nombres de
  `menu-mesa/src/api/operaciones.ts`; ese cliente sí manda `operationName`, spec 023). Se mide
  sobre el **build de producción** del menú (`vite build` + `vite preview`): en desarrollo,
  `StrictMode` de React ejecuta cada efecto dos veces a propósito y la carga hace dos
  `MenuProductos`, algo que el cliente real nunca ve. *(Corregido el 16/12: el test buscaba
  `Productos` o `CatalogoSitio`, aceptaba cualquier cantidad mayor que cero y corría contra
  `npm run dev`.)*

### Casos borde

- El navegador de Playwright no está instalado → la suite falla con el mensaje de Playwright; el
  README indica `npx playwright install chromium`.
- El puerto 3000 está ocupado (por ejemplo, la app en Docker con `APP_PORT=3000`) → Playwright falla
  al levantar el servidor; no se reutiliza un servidor existente, porque podría no estar en modo test.
- `resetear` o `sembrar` devuelven `errors` → el `beforeEach` lanza un error con ese mensaje y el test
  no corre con datos sucios.

## Requisitos *(obligatorio)*

- **FR-001**: `npm run test:e2e` MUST correr los recorridos de la raíz sin Docker, con el servidor real
  en `NODE_ENV=test` y PGlite.
- **FR-002**: El servidor E2E MUST negarse a arrancar si `NODE_ENV` no es `test` (CA-3).
- **FR-003**: Cada test MUST empezar con `resetear` y `sembrar` por `POST /graphql`, con token CSRF y
  operaciones con nombre (`Resetear`, `Sembrar`).
- **FR-004**: Los tests MUST interactuar como un usuario (clics, formularios). Las únicas llamadas
  directas a la API permitidas son `resetear`, `sembrar`, la verificación de `pedido(id)` en CA-8 y el
  cambio de estado de 020 CA-7.
- **FR-005**: Los nombres de los tests MUST empezar con su criterio (`CA-4: …`, `019 CA-11: …`,
  `020 CA-8: …`).
- **FR-006**: No se agregan dependencias: `@playwright/test` y `@electric-sql/pglite` ya están en
  `devDependencies`.
- **FR-007**: No se modifica `docker-compose.yml`, el `Dockerfile` ni la configuración de la base
  (regla 11 de `AGENTS.md`).

## Contrato

Sin cambios en el SDL. Se usan `resetear` y `sembrar` (spec 001, solo en test) y las operaciones ya
existentes del front.

## Casos de error

No hay errores nuevos de la API. Los que se verifican en el navegador:

| Situación | `extensions.code` | Qué se ve | CA |
|---|---|---|---|
| Mesa inexistente | `BAD_USER_INPUT` | el `message` en `#pedido-feedback`; el carrito sigue | 019 CA-11 |
| Login fallido | `UNAUTHENTICATED` | el mismo `message` para usuario o contraseña | 019 CA-13 |
| Transición inválida | `BAD_USER_INPUT` | el `message` en `#barra-feedback`; la cola sigue | 020 CA-7 |
| Servidor E2E fuera de test | — | sale con código 1 | CA-3 |

## Riesgos de seguridad

- **Mutaciones de test**: `resetear` y `sembrar` borran datos. Solo existen con `NODE_ENV=test`
  (001, CA-21) y el servidor E2E se niega a arrancar en otro entorno (CA-3), con una base en memoria
  que desaparece al terminar.
- **Contraseñas de test**: las `SEED_*_PASSWORD` de la configuración de Playwright solo valen para esa
  base en memoria; no son las de Docker ni se documentan como credenciales reales.
- **CSRF (falla 8)**: los helpers piden el token como el front; no se desactiva el control para los
  tests.
- **Inyección GraphQL y XSS (fallas 1 y 5–7)**: CA-5 y 019 CA-14 verifican en el navegador que los
  valores viajan en `variables` y que el texto del usuario no se interpreta como HTML.
- **Autorización (fallas 18–19, 30)**: 020 CA-3 y CA-4 verifican que la barra no muestra la cola ni los
  botones a quien no tiene el rol (además del control del servidor, que prueban la 006 y la 016).

## Criterios de éxito

- **SC-001**: `npm run test:e2e` termina en verde en menos de 2 minutos en una notebook del grupo.
- **SC-002**: Los dos recorridos del enunciado (CA-4 y CA-7/CA-8) y todos los tests heredados de la
  019 y la 020 existen y nombran su criterio.
- **SC-003**: El README explica cómo correr los E2E (instalar el navegador, comando, qué levanta).

## Supuestos

- La 020 está mergeada antes de implementar esta spec (las Historias 3 y 5 la necesitan).
- Las contraseñas de prueba viven **una sola vez** en `e2e/credenciales.ts`: la configuración de
  Playwright las pasa al servidor (`SEED_*_PASSWORD`) y los tests las leen del mismo módulo. El
  proceso de los tests no recibe el `env` del `webServer`, así que no puede leerlas de
  `process.env`. *(Agregado el 16/12: 019 CA-13 y CA-14 iniciaban sesión con una contraseña que no
  era la sembrada.)*
- La barista inicia sesión desde el formulario del sitio (`index.html`, ya en GraphQL por la 019): la
  cookie de sesión es del sitio y sirve para `barra.html`. Así los E2E no dependen de la 021 (panel
  admin).
- `menu-mesa/` tiene sus propias dependencias (`npm ci` dentro de la carpeta) y su propio
  `playwright.config.ts`; por eso va en un script aparte.
- Fuera de alcance: correr los E2E en CI y los E2E del panel admin (021).
