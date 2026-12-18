# REST vs GraphQL — qué ganamos y qué perdimos

> Las mediciones REST se tomaron el 07/12/2026, antes de la migración; las de GraphQL, el 16/12/2026.
> Las dos con DevTools y Docker, en las mismas condiciones.

## Mediciones con DevTools

**Cómo se midió:** Chrome DevTools → Network, con *Disable cache* activado. La app corría con
`docker compose up -d --build` en `http://localhost:8080`. Los valores con formato `a / b` son los que
muestra DevTools: filtrado por **Fetch/XHR** / **total** de la página (incluye HTML, CSS, JS e imágenes).

### Antes: API REST

| Escenario | Peticiones (Fetch/XHR / total) | Transferido | Recursos | Finish (sin throttling) | Finish (Slow 4G) |
|---|---|---|---|---|---|
| Panel admin: carga inicial después del login | 10 / 13 | 17,1 kB / 67,3 kB | 8,7 kB / 56,1 kB | 160 ms | 3,79 s |
| Panel admin: pestaña *Pedidos* | 0 adicionales¹ | — | — | — | — |
| Ver **un** pedido con sus ítems (`GET /api/pedidos/:id`) | 1 | 1,2 kB | 384 B | — | — |
| Ver los **5** pedidos con sus ítems | 1 + 5 = **6**² | ≈ 6 kB² | — | — | — |
| Sitio del cliente: carga del menú³ | 2 / 5 | 7,5 kB / 52,4 kB | 5,8 kB / 48,0 kB | 79–118 ms | 2,01 s |
| Sitio del cliente: enviar pedido (`csrf-token` + `POST /api/pedidos`)⁴ | 2 | 2,3 kB | 552 B | 17 ms (5 + 12) | — |

¹ El panel carga todo al iniciar sesión (`cargarTodo()` en `src/public/js/admin.js:169`: resumen, pedidos,
productos, reportes y usuarios). Cambiar a la pestaña *Pedidos* no hace peticiones nuevas. Al repetir la
medición con la pestaña abierta se obtuvo lo mismo que en la carga inicial (10 / 13, 163 ms).

² Calculado: `GET /api/pedidos` trae la lista **sin ítems**, así que ver el detalle de los 5 pedidos que
había en la base exige 1 petición de lista más 1 por pedido. Es el patrón N+1 del lado del cliente que
motivó la migración.

³ Las 2 peticiones Fetch/XHR son el catálogo (`GET /api/productos`, 6,6 kB) y las reseñas
(`GET /api/comentarios`, 0,9 kB), confirmadas en DevTools. Sin throttling tardan 7 y 9 ms; en Slow 4G,
625 y 596 ms. El *Finish* sin throttling dio 79 ms en una medición y 118 ms en otra. El catálogo devuelve el
objeto completo de cada producto aunque el menú solo muestra nombre y precio: es la sobrecarga de datos que
GraphQL evita pidiendo solo esos campos. En una primera medición sin separar los escenarios se habían
registrado 3 peticiones (3,6 kB).

⁴ Antes de cada escritura el cliente pide un token anti-CSRF (`GET /api/csrf-token`, `app.js:46`) y después
envía el pedido (`POST /api/pedidos` → 201, `app.js:64`). Con GraphQL, `csrfPrevention` de Apollo exige
`Content-Type: application/json` o un header propio, así que esa petición previa podría desaparecer.

### Después: API GraphQL

Medido el 16/12/2026 igual que la tabla REST: DevTools → Network, *Disable cache*, Docker en
`http://localhost:8080`, mismo formato `Fetch/XHR / total`. **Misma base que la medición REST**:
volumen recreado (`docker compose down -v`), semilla nueva (5 usuarios, 20 productos, sin reseñas) y
5 pedidos cargados antes de medir (mesas 1 a 5, 2 × Espresso Mediano Colombia + 1 × Muffin cada
uno). Se midió en el orden panel → menú → enviar pedido, para que el pedido del último escenario no
cambiara los datos del panel.

| Escenario | Peticiones (Fetch/XHR / total) | Transferido | Recursos | Finish (sin throttling) | Finish (Slow 4G) |
|---|---|---|---|---|---|
| Panel admin: carga inicial después del login (`LoginPanel` + `PanelAdmin`)⁵ | 2 / 6 | 4,9 kB / 58,1 kB | 3,2 kB / 52,6 kB | 113 ms | 2,73 s |
| Panel admin: pestaña *Pedidos* | 0 adicionales | — | — | — | — |
| Ver los pedidos **con sus ítems** (cola de `barra.html`, `ColaBarra`)⁶ | 1 por refresco (10 s) | 1,2 kB | — | 10 ms | 575 ms |
| Sitio del cliente: carga del menú (`CatalogoSitio`, `ResenasSitio`, `SesionSitio`)⁷ | 3 / 7 | 5,3 kB / 60,2 kB | 2,7 kB / 53,9 kB | 109 ms | 2,08 s |
| Sitio del cliente: enviar pedido (`CrearPedido`) | 1 | 957 B | 90 B | 16 ms | — |

⁵ `LoginPanel` 0,9 kB (6 ms) y `PanelAdmin` 4,0 kB (9 ms). En Slow 4G, 623 y 630 ms: van una
después de la otra (primero el login, después el panel).

⁶ Medido durante la spec 020, con otra base; no se repitió en esta medición.

⁷ `CatalogoSitio` 3,5 kB, `ResenasSitio` 0,9 kB y `SesionSitio` 0,9 kB, 10 ms cada una. En Slow 4G,
624, 608 y 624 ms: salen en paralelo, así que una petición más casi no suma tiempo.

#### Comparación

| Escenario | Peticiones Fetch/XHR | Transferido Fetch/XHR | Finish | Slow 4G |
|---|---|---|---|---|
| Panel admin después del login | 10 → **2** | 17,1 kB → **4,9 kB** | 160 → **113 ms** | 3,79 → **2,73 s** |
| Pedidos con sus ítems | 6 → **1** | ≈ 6 kB → **1,2 kB** | — | — |
| Menú del sitio | 2 → 3 | 7,5 kB → **5,3 kB** | 79–118 → 109 ms | 2,01 → 2,08 s |
| Enviar pedido | 2 → **1** | 2,3 kB → **957 B** | 17 → 16 ms | — |

- **Panel admin: de 10 peticiones a 2 y de 17,1 kB a 4,9 kB** (un 71 % menos), con los mismos datos.
  `PanelAdmin` (spec 021) trae pedidos, catálogo, reporte y usuarios en una sola operación; con REST
  eran el resumen, los pedidos, los productos, cuatro reportes y los usuarios por separado. En
  Slow 4G es donde más se nota: de 3,79 s a 2,73 s, porque cada petición paga la latencia de la red.
  Su costo es 370, lejos del máximo de 10 000 (falla 28).
- **Pedidos con ítems: de 6 peticiones a 1.** Es el N+1 del lado del cliente que motivó la migración:
  con REST, la lista no traía ítems y había que pedir cada pedido; con GraphQL, `ColaBarra` trae
  pedidos, mesa e ítems juntos, y DataLoader evita el N+1 del lado del servidor (tabla siguiente).
- **Enviar pedido: de 2 a 1 y de 2,3 kB a 957 B.** Ya no hace falta `GET /api/csrf-token` antes de
  escribir: sin sesión no hay nada que suplantar, y con sesión la cookie `csrf` la pone el login;
  `graphql.js` la reenvía en `X-CSRF-Token` y `csrfPrevention` de Apollo exige
  `Content-Type: application/json`. En localhost el tiempo es el mismo (17 → 16 ms); en una red real
  pesa ahorrarse una ida y vuelta entera.
- **Menú: de 2 a 3.** No es una pérdida de la migración sino una función nueva: la 019 agregó el
  login de reseñas y `SesionSitio` pregunta si hay sesión. Las tres consultas son independientes y
  podrían ir en **una** operación con tres campos raíz; se dejaron separadas para que una falla en
  reseñas no deje sin catálogo. Aun con una petición más, se transfiere menos (7,5 kB → 5,3 kB):
  `CatalogoSitio` pide solo nombre, tipo, tamaño, precio y origen y transfiere 3,5 kB, contra los
  6,6 kB de `GET /api/productos` con el objeto completo. El tiempo quedó prácticamente igual (Slow 4G
  2,01 → 2,08 s): las tres consultas salen en paralelo y lo que domina es la latencia, no el tamaño.
  Juntarlas en una operación ahorraría esa diferencia.

#### Consultas SQL: cola con ítems y productos (N+1 vs DataLoader)

| Escenario | Sin loaders | Con loaders |
|---|---|---|
| `pedidos { … items { producto } }` con 2 pedidos | 1 + 2 = 3 | 3 |
| `pedidos { … items { producto } }` con 20 pedidos | 1 + 20 = 21 | 3 |
| `pedidos { mesa { pedidos(estado: PENDIENTE) } }` con 20 pedidos de 5 mesas | 1 + 20 = 21 | 2 |

Con DataLoader, la cantidad de consultas no depende de N: `pedidos` (1), ítems de todos
los pedidos (1) y productos de todos los ítems (1). Para `Mesa.pedidos` alcanza con la
raíz (1) y una consulta agrupada por estado (1).

## Qué ganamos y qué perdimos

### Cantidad de peticiones y datos de más (ganamos)

Ver las tablas de arriba. Cada pantalla pide exactamente los campos que muestra: el menú no pide
`gramosCafe`, la lista de pedidos del panel no pide ítems y la cola de la barra no pide precios. En
la pantalla de pedidos pasamos de 6 peticiones a 1, y en el panel de 10 a 2.

### Caché HTTP (perdimos)

Con REST, cada recurso tenía su URL (`GET /api/productos`, `GET /api/comentarios`) y el navegador,
un proxy o una CDN podían cachearlo con `Cache-Control` y `ETag` sin que la app hiciera nada. Con
GraphQL todo es `POST /graphql`: los `POST` no se cachean, y aunque se usara `GET` la URL cambia
con cada consulta y sus variables. El catálogo, que cambia poco y es lo más pedido, hoy se descarga
entero en cada visita. Para recuperarlo habría que usar caché del lado del cliente (Apollo Client,
por ejemplo), `GET` con **operaciones persistidas** (un hash fijo por consulta que sí se puede
cachear) o una caché en el servidor por operación. Ninguna está en el alcance del TP.

### Códigos de estado (perdimos claridad, ganamos un formato único)

Con REST, el código HTTP decía qué pasó: 400, 401, 403, 404, 429, 500. Con GraphQL casi todo
responde **HTTP 200**, incluso con errores, y el detalle va en `errors[].extensions.code`
(`BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `TOO_MANY_REQUESTS`,
`INTERNAL_SERVER_ERROR`). Consecuencias que vimos en el TP:

- El front no puede mirar solo `res.ok`: `graphql.js` revisa `errors` en cada respuesta (019).
- Los monitoreos y los logs que cuentan 4xx/5xx dejan de ver los errores de negocio; hay que
  contarlos por `extensions.code`.
- Una respuesta puede ser **parcial**: `data` con lo que salió bien y `errors` con lo que no
  (por ejemplo, `pedido { mesa { pedidos } }` como anónimo devuelve el pedido con `mesa: null`,
  falla 30).
- Algunos errores siguen usando HTTP: validación y costo (400), cuerpo demasiado grande (413) y CSRF
  (403), porque ocurren antes de ejecutar la operación o fuera de Apollo.

A cambio, todos los errores tienen el mismo formato y un mensaje en castellano apto para el usuario.

### Subida de archivos (la dejamos en REST)

GraphQL no tiene un tipo para archivos. Las opciones son el *multipart request spec* (que obliga a
aceptar `multipart/form-data` en `/graphql` y debilita la protección CSRF de Apollo, que justamente
rechaza ese tipo de contenido) o mandar el archivo en base64 dentro de una variable (lo que choca con
el límite de 100 KB del cuerpo, falla 32). Por eso la subida de imágenes del panel sigue siendo la
única ruta REST, `POST /api/admin/imagenes`, con las validaciones del TP4: solo admin, CSRF, lista
blanca de extensiones, *magic number* y 2 MB. En el front la llama `subirImagen` desde `graphql.js`
(spec 021), para que siga habiendo un solo archivo con `fetch`.

### Superficie de ataque nueva (perdimos)

Un único endpoint que acepta consultas arbitrarias trae fallas que REST no tenía: introspección,
alias, profundidad, costo, batching, autorización por campo, sugerencias y tamaño del cuerpo (fallas
25 a 32, ver `SEGURIDAD-GRAPHQL.md`). Con REST, cada ruta hacía una sola cosa con un costo acotado;
con GraphQL hubo que agregar límites explícitos para cada una de esas dimensiones.

### Contrato tipado (ganamos)

El esquema SDL es la única fuente de verdad: los tipos de TypeScript de los resolvers se generan con
`npm run codegen`, y los tests de la 021 validan cada operación del panel contra el SDL. Un campo
mal escrito en el front falla en un test, no en producción.
