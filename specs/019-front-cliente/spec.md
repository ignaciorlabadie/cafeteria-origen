# Especificación: 019 — Front del cliente y retiro de REST

**Rama**: `feature/019-front-cliente`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: Migración del frontend
**Depende de**: 002 a 018 (API GraphQL estable)

## 1. Contexto

El sitio del cliente (`src/public/index.html`, `src/public/js/app.js`) tiene que funcionar igual que
antes pero hablando **solamente** con `/graphql`. Un solo módulo, `src/public/js/graphql.js`,
expone `consultar(operacion, variables)`; ningún otro archivo hace `fetch`. Las operaciones llevan
nombre y los valores viajan en variables, nunca interpolados.

Esta spec también cierra la migración: retira las rutas REST de negocio y deja únicamente
`GET /api/salud` y `POST /api/admin/imagenes`.

## 2. Criterios de aceptación

### CA-1 — Un solo cliente HTTP

- **Dado** el front compilado/servido.
- **Cuando** se busca `fetch` en `src/public/js`.
- **Entonces** solo aparece en `graphql.js`.
- **Y** `graphql.js` expone `consultar(operacion, variables)`.

### CA-2 — Operaciones nombradas y sin interpolar

- **Dado** cada pantalla.
- **Cuando** define sus operaciones.
- **Entonces** son constantes con nombre (`query Menu`, `mutation CrearPedido`, …).
- **Y** los valores del usuario viajan en `variables`; no hay concatenación en el texto de la
  consulta.

### CA-3 — Solo los campos necesarios

- **Dado** la consulta del menú.
- **Cuando** se envía.
- **Entonces** no pide `gramosCafe` ni campos que la pantalla no usa.
- **Y** la lista de pedidos de la pantalla no pide los ítems si no los muestra.

### CA-4 — Manejo de errores de GraphQL

- **Dado** una respuesta HTTP 200 con `errors`.
- **Cuando** el cliente la recibe.
- **Entonces** revisa `errors`, muestra `message` con `textContent` y no pierde el estado de la
  pantalla.
- **Y** si un pedido es rechazado, el carrito se conserva.

### CA-5 — Validación de respuestas

- **Dado** una respuesta de GraphQL.
- **Cuando** el cliente la procesa.
- **Entonces** la valida con un esquema Zod por operación antes de pintarla.
- **Y** una respuesta inesperada muestra un error genérico sin romper la página.

### CA-6 — Sin llamadas REST

- **Dado** el sitio del cliente.
- **Cuando** se navega y se crea un pedido.
- **Entonces** no se llama a ninguna ruta REST de negocio.
- **Y** solo quedan `GET /api/salud` y, para el panel, `POST /api/admin/imagenes`.

### CA-7 — Seguimiento de pedido

- **Dado** un pedido creado.
- **Cuando** el cliente consulta su estado.
- **Entonces** usa `query Pedido($id: ID!)` y muestra estado, ítems y total.
- **Y** un pedido inexistente muestra el mensaje de `NOT_FOUND` sin romper la pantalla.

### CA-8 — Retiro de REST

- **Dado** el servidor.
- **Cuando** se intenta una ruta REST de negocio retirada (`/api/productos`, `/api/pedidos`,
  `/api/comentarios`, `/api/auth/*`, `/api/admin/*` salvo imágenes).
- **Entonces** responde 404.
- **Y** `check-security.ts` ya no apunta a rutas retiradas.
- **Y** `npm test` y `npm run test:seguridad` siguen en verde con la batería migrada según la tabla
  de “Migración de tests del TP4”, sin borrar tests sin justificar.

### CA-9 — CSRF en la subida

- **Dado** el panel.
- **Cuando** sube una imagen por REST.
- **Entonces** lee el token `csrf` de la cookie y lo envía en el header correspondiente.

### CA-10 — E2E del cliente

- **Dado** la app real con Playwright y la base reiniciada y sembrada antes de cada test
  (`Mutation.resetear` + `Mutation.sembrar` en `beforeEach`).
- **Cuando** un cliente arma un pedido y lo envía.
- **Entonces** ve la confirmación con el total y puede seguir el pedido por id.
- **Y** el recorrido usa la API real, no mocks, y es uno de los dos recorridos E2E que pide el PDF.

## 3. Contrato SDL

No cambia. Consume el esquema de 002–018.

## 4. Errores

| Caso | `extensions.code` | Comportamiento del front |
|---|---|---|
| Validación | `BAD_USER_INPUT` | Muestra el mensaje y conserva el carrito |
| Pedido inexistente | `NOT_FOUND` | Muestra “No encontramos ese pedido” |
| Límite | `TOO_MANY_REQUESTS` | Muestra el mensaje y reintenta más tarde |
| Sesión | `UNAUTHENTICATED` | Redirige al login |
| Permiso | `FORBIDDEN` | Muestra “No tenés permiso” |
| Interno | `INTERNAL_SERVER_ERROR` | Mensaje genérico |

## 5. Diseño

### Cliente GraphQL

`src/public/js/graphql.js`:

```js
export async function consultar(operacion, variables = {}) {
  const respuesta = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: operacion, variables }),
    credentials: 'same-origin',
  });
  const cuerpo = await respuesta.json();
  if (cuerpo.errors?.length) throw new ErrorGraphQL(cuerpo.errors);
  return cuerpo.data;
}
```

- No interpola variables.
- Revisa `errors` aunque el HTTP sea 200.
- Adjunta el header CSRF solo para la subida, no para GraphQL (Apollo usa `Content-Type`).

### Páginas

- `index.html` carga `app.js` como `<script type="module">` y `app.js` importa `consultar` desde
  `graphql.js`. Sin `type="module"`, el `export` de `graphql.js` no se puede importar.
- `app.js` define las operaciones del menú, el pedido y el seguimiento.
- Cada operación tiene su esquema Zod de respuesta.
- El render usa `textContent`, nunca `innerHTML` con datos del servidor.

### Retiro de REST

- Eliminar `src/routes/productos.routes.ts`, `pedidos.routes.ts`, `comentarios.routes.ts`,
  `auth.routes.ts`, `reportes.routes.ts` y las rutas de `admin.routes.ts` que no sean imágenes.
- Conservar `GET /api/salud`.
- Renombrar la subida a `POST /api/admin/imagenes` y actualizar el panel.
- Eliminar la columna transitoria `pedidos.mesa` (texto) una vez que ninguna consulta la usa; la
  fuente de verdad es `mesa_id`. Esto cierra lo que 004 dejó pendiente “hasta 019”.
- Consumir `Mutation.resetear` y `Mutation.sembrar` (implementadas en 001 y 004) y el
  `playwright.config.ts` de 001. Esta spec no los crea: solo los usa en el `beforeEach` de los E2E.
- Actualizar `app.ts`, `check-security.ts`, los scripts de test y la documentación.

### Migración de tests del TP4

El PDF exige migrar los tests funcionales que sigan teniendo sentido y justificar cada borrado. El
mapeo es:

| Test del TP4 | Destino en GraphQL | Acción |
|---|---|---|
| `tests/productos.test.ts` | 002 (`productos`, filtros) y 003 (precios) | Migrar |
| `tests/pedidos.test.ts` | 004 (`crearPedido`), 005 (`pedido`), 006 (cola) | Migrar |
| `tests/auth.test.ts` | 008 (`login`, `logout`, `yo`) | Migrar |
| `tests/reportes.test.ts` | 009 (reportes del panel) y 021 (E2E) | Migrar |
| `tests/seguridad.test.ts` | 011–018 (`tests/seguridad-graphql/**`) | Migrar |
| `tests/seguridad-login.test.ts` | 008 y 012 (mensajes genéricos y rate limit) | Migrar |
| `tests/seguridad-fuerza-bruta.test.ts` | 012 (rate limit por intento) | Migrar |

Solo se elimina un test si su comportamiento ya no existe (por ejemplo, una ruta REST retirada) y el
PR lo justifica. Los tests de “el sitio se sirve” y `/api/salud` se conservan adaptados al front con
`type="module"`.

### Riesgos de seguridad

- Interpolar variables reabre la inyección de GraphQL: usar siempre `variables`.
- Pintar con `innerHTML` reabre el XSS almacenado de las reseñas.
- El retiro de REST no debe dejar una ruta de administración sin auth.
- La subida conserva extensión, MIME, tamaño y nombre seguro del TP4.

## 6. Autorización

- El front no decide permisos: muestra lo que la API permite y maneja `FORBIDDEN`.
- El panel y la barra siguen exigiendo sesión.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Crear `graphql.js`, cambiar `index.html` a `type="module"` y migrar `app.js`.
2. Agregar esquemas Zod de respuesta.
3. Usar `resetear` + `sembrar` (001/004) en el `beforeEach` de los E2E y migrar los tests del TP4.
4. Retirar las rutas REST de negocio, renombrar la subida y eliminar `pedidos.mesa`.
5. E2E del cliente.

## 8. Fuera de alcance

- Migrar el menú React del TP3 (opcional del PDF).
- Rediseño visual.
- Service worker o PWA.

## 9. Decisiones y preguntas resueltas

- La subida de imágenes sigue siendo REST y pasa a `/api/admin/imagenes`.
- El retiro de REST se hace en esta spec, no antes, para no romper los tests del TP4.
- El cliente usa `fetch` con `credentials: 'same-origin'` para la cookie de sesión.
- `index.html` pasa a `<script type="module">`: sin eso, el `export` de `graphql.js` no funciona.
- `sembrar` y `playwright.config.ts` ya existen (001 y 004). Esta spec solo los consume; si se
  implementaran acá, 008 y 010 no podrían quedar en verde antes de la Fase 4.
- `pedidos.mesa` se elimina en esta spec; ya no hay REST transitorio que la use.
- Los tests del TP4 se migran, no se borran: solo se elimina un test cuando el comportamiento
  desaparece (ruta REST retirada) y el PR lo justifica.
