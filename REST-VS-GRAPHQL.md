# REST vs GraphQL — qué ganamos y qué perdimos

> Documento en construcción. Las mediciones REST se tomaron el 07/12/2026, antes de la migración.
> La columna GraphQL se completa al terminar la Fase 4.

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

| Escenario | Peticiones | Transferido | Finish | Slow 4G |
|---|---|---|---|---|
| Panel admin: carga inicial | | | | |
| Cola de la barra (`barra.html`): pedidos + ítems + mesa | 1 POST `/graphql` por refresco (10 s) | 1.2 kB | 10 ms | 575 ms |
| Sitio del cliente: carga del menú | | | | |
| Sitio del cliente: enviar pedido | | | | |

#### Consultas SQL: cola con ítems y productos (N+1 vs DataLoader)

| Escenario | Sin loaders | Con loaders |
|---|---|---|
| `pedidos { … items { producto } }` con 2 pedidos | 1 + 2 = 3 | 3 |
| `pedidos { … items { producto } }` con 20 pedidos | 1 + 20 = 21 | 3 |
| `pedidos { mesa { pedidos(estado: PENDIENTE) } }` con 20 pedidos de 5 mesas | 1 + 20 = 21 | 2 |

Con DataLoader, la cantidad de consultas no depende de N: `pedidos` (1), ítems de todos
los pedidos (1) y productos de todos los ítems (1). Para `Mesa.pedidos` alcanza con la
raíz (1) y una consulta agrupada por estado (1).

## Temas a desarrollar (después de la migración)

- **Caché HTTP:** con REST, los `GET` se pueden cachear por URL. Con GraphQL todo es `POST /graphql` y se
  pierde la caché HTTP del navegador y de los proxies.
- **Códigos de estado:** pasan de 400/401/403/404/429/500 a HTTP 200 con `errors[].extensions.code`.
- **Subida de archivos:** queda como única ruta REST (`POST /api/admin/imagenes`).
- **Cantidad de peticiones:** ver las tablas de arriba.
- **Sobrecarga de datos:** cada pantalla pide solo los campos que usa.
