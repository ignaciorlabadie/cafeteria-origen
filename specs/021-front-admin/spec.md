# Especificación: 021 — Panel de administración

**Rama**: `feature/021-front-admin`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: Migración del frontend (`admin.html`)
**Depende de**: 009 (administración), 014 (paginación), 019 (cliente GraphQL)

## 1. Contexto

`admin.html` tiene que funcionar igual que en el TP4 pero hablando con `/graphql`. Migra usuarios,
roles, reportes, prueba de conexión, CRUD de productos y cambio de contraseña. La **única** llamada
REST que conserva es la subida de imágenes (`POST /api/admin/imagenes`).

## 2. Criterios de aceptación

### CA-1 — Solo GraphQL

- **Dado** `admin.js`.
- **Cuando** se busca `fetch`.
- **Entonces** solo aparece en `graphql.js`, salvo la subida de imágenes.
- **Y** todas las operaciones tienen nombre y usan variables.

### CA-2 — Usuarios y roles

- **Dado** una sesión de ADMIN.
- **Cuando** abre la sección de usuarios.
- **Entonces** consulta `usuarios { id usuario rol }` y permite `cambiarRol`.
- **Y** un `FORBIDDEN`, `NOT_FOUND` o `BAD_USER_INPUT` se muestra con `textContent`.
- **Y** no se muestra ni se pide `password`.

### CA-3 — Reportes y pedidos del panel

- **Dado** el panel.
- **Cuando** elige un rango de fechas y consulta.
- **Entonces** usa `reportePorOrigen(desde, hasta, mesaId)` y pinta origen, unidades y facturado.
- **Y** el resumen y la sección de reportes usan `facturacion`, `masVendido`, `cantidadVendida` y
  `ticketPromedio`, y la tabla de ventas usa `ventasPorVariedad(variedad)`.
- **Y** la lista de pedidos usa la query `pedidos` de 006, no `/api/pedidos`.
- **Y** una fecha inválida muestra el error de `BAD_USER_INPUT` sin romper la tabla.
- **Y** `/_diagnostico` deja de mostrarse porque 009 lo elimina por seguridad; el resto del panel
  funciona igual que en el TP4.

### CA-4 — Probar conexión

- **Dado** el panel.
- **Cuando** ejecuta `probarConexion(host)`.
- **Entonces** muestra solo el resultado booleano.
- **Y** un host no permitido muestra el mensaje de `BAD_USER_INPUT`.

### CA-5 — CRUD de productos

- **Dado** el panel.
- **Cuando** crea, actualiza o elimina un producto.
- **Entonces** usa las mutaciones de 009 y refresca la lista.
- **Y** el formulario no permite enviar `precio` ni `total`.
- **Y** un nombre duplicado muestra el mensaje y conserva los datos del formulario.

### CA-6 — Cambio de contraseña

- **Dado** el panel.
- **Cuando** cambia su contraseña.
- **Entonces** usa `cambiarContrasena` con el id de la sesión.
- **Y** una contraseña corta muestra el error de `BAD_USER_INPUT`.

### CA-7 — Subida de imágenes

- **Dado** el formulario de producto.
- **Cuando** sube una imagen.
- **Entonces** usa `POST /api/admin/imagenes`.
- **Y** lee el token `csrf` de la cookie y lo envía.
- **Y** conserva las validaciones de extensión, MIME, tamaño y nombre seguro del TP4.

### CA-8 — Manejo de sesión

- **Dado** un `UNAUTHENTICATED`.
- **Cuando** el panel recibe el error.
- **Entonces** redirige al login.
- **Y** un `FORBIDDEN` muestra “No tenés permiso” sin cerrar la sesión.

### CA-9 — Un solo cliente

- **Dado** el panel.
- **Cuando** se busca `fetch` o `XMLHttpRequest`.
- **Entonces** solo `graphql.js` los usa, salvo la subida.

### CA-10 — E2E

- **Dado** la app real y la base reiniciada y sembrada antes de cada test (`resetear` + `sembrar`).
- **Cuando** un admin inicia sesión, ve usuarios, cambia un rol, consulta los reportes y crea un
  producto.
- **Entonces** todo el recorrido funciona sin llamadas REST de negocio.
- **Y** el `beforeEach` del E2E ejecuta `resetear` y `sembrar` para partir de datos conocidos.

## 3. Contrato SDL

No cambia. Consume 009, 014 y 008.

## 4. Errores

| Caso | `extensions.code` | Comportamiento |
|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | Redirige al login |
| Rol insuficiente | `FORBIDDEN` | Muestra “No tenés permiso” |
| Validación | `BAD_USER_INPUT` | Muestra el mensaje y conserva el formulario |
| No encontrado | `NOT_FOUND` | Aviso y refresco de la lista |
| Límite | `TOO_MANY_REQUESTS` | Aviso y reintento más tarde |

## 5. Diseño

### Operaciones

- `query Usuarios`, `mutation CambiarRol`, `query ReportePorOrigen`, `mutation ProbarConexion`,
  `query Productos`, `query Pedidos`, `query Facturacion`, `query MasVendido`,
  `query CantidadVendida`, `query TicketPromedio`, `query VentasPorVariedad`,
  `mutation CrearProducto`, `mutation ActualizarProducto`, `mutation EliminarProducto`,
  `mutation CambiarContrasena`.
- Variables siempre, sin interpolar.
- El panel adapta las formas: `cantidadVendida` pasa de objeto a lista de `{ tipo, unidades }` y
  `ticketPromedio` pasa de `data.promedio` a `data.ticketPromedio` porque el SDL lo declara escalar.
- `admin.html` carga `admin.js` como `<script type="module">` y este importa `consultar` desde
  `graphql.js`; sin `type="module"` el `export` no funciona.

### Subida

- `subirImagen(archivo)` en `admin.js` usa `fetch('/api/admin/imagenes', ...)` con el header CSRF.
- El resto del panel usa `graphql.js`.

### Riesgos de seguridad

- No volver a `innerHTML` con datos de usuario.
- No enviar el hash ni la contraseña en consultas.
- El token CSRF debe leerse de la cookie, no hardcodearse.
- La subida no debe aceptar SVG ni HTML.

## 6. Autorización

Todas las operaciones exigen ADMIN en el servidor; el panel solo muestra las secciones y maneja los
errores.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Migrar `admin.js` a `graphql.js`.
2. Implementar usuarios, roles, reportes y conexión.
3. Implementar CRUD y contraseña.
4. Conservar la subida por REST con CSRF.
5. E2E del recorrido admin.

## 8. Fuera de alcance

- Nuevas funciones de administración.
- Gestión de mesas.
- Diagnóstico del servidor.

## 9. Decisiones y preguntas resueltas

- La única llamada REST es la subida de imágenes.
- El panel no muestra passwords ni hashes.
- Los errores se pintan con `textContent`.
- Los cinco reportes REST se reemplazan por queries GraphQL de 009 para que el panel no pierda
  funcionalidad.
- `/_diagnostico` no se migra: 009 lo elimina porque filtraba información del servidor.
