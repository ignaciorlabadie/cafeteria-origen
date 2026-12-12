# Cafetería Origen · Menú de mesa (React)

Menú de mesa de Cafetería Origen, pensado para el celular: el cliente escanea el QR de su mesa,
arma el pedido y lo sigue. Viene del TP3 y en el TP final se migró a la API **GraphQL**
(spec [`023-menu-mesa-graphql`](../specs/023-menu-mesa-graphql/spec.md), opcional del enunciado).

## Stack

- Vite 7 + React 19 + TypeScript (`strict: true`, sin `any`)
- Bootstrap 5 personalizado con SASS
- Zod 4: un esquema por operación GraphQL
- Vitest 3 + React Testing Library + user-event + jest-dom
- MSW 2 con handlers `graphql.query` / `graphql.mutation`
- Playwright para los E2E

Tiene su propio `package.json`, separado del de la API, para no mezclar las dependencias de React
con las de la raíz.

## Instalación

```bash
cd menu-mesa
npm ci
```

## Ejecución

1. Levantar la API desde la raíz del repo (con la base de datos en Docker):

   ```bash
   docker compose up -d --build
   ```

2. Levantar el menú:

   ```bash
   cd menu-mesa
   npm run dev
   ```

El menú queda en http://localhost:5173 (con mesa: http://localhost:5173/?mesa=4). El proxy de Vite
envía `/graphql` a `http://localhost:3000` **sin reescribir el `Host`** (`changeOrigin: false`). El
middleware anti-CSRF del TP4 compara `Origin` con `Host`, y con `changeOrigin: true` las mutaciones
recibirían 403.

> `crearPedido` y `pedido(id)` dependen de las specs 004 y 005. Hasta que estén mergeadas, la API
> responde `NOT_IMPLEMENTED` y el menú muestra ese mensaje sin perder el carrito.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck estricto + build de producción |
| `npm run lint` | ESLint |
| `npm test` | Unitarios, componentes e integración (sin API ni Docker) |
| `npm run test:watch` | Vitest en modo watch |
| `npm run test:e2e` | E2E con Playwright (pendiente de adaptar a GraphQL, ver abajo) |

## Tests

`npm test` corre todo sin la API: MSW intercepta `POST /graphql` y responde según el nombre de la
operación (`graphql.link('http://localhost:5173/graphql')`). Los tests nombran su criterio de la
spec 023 (`CA-2: manda los valores solo en variables…`).

- `src/test/unit/`: funciones puras, esquemas de cada operación (`operaciones.test.ts`), etiquetas
  de estado y un control estático del código (`fuente.test.ts`: el único `fetch` está en
  `src/api/graphql.ts` y nadie usa `innerHTML`).
- `src/test/components/`: componentes con React Testing Library.
- `src/test/integration/`: el cliente GraphQL (`graphql.test.ts`), las operaciones del dominio y los
  recorridos del menú y la confirmación con MSW.
- `e2e/`: recorridos con Playwright del TP3. **Todavía apuntan al backend REST del TP3**: se adaptan
  a `resetear`/`sembrar` de GraphQL en la spec 022, que define el entorno E2E (la tarea T020 de la
  023 se movió allá).

## Cómo habla con la API

Todo pasa por `consultar(operacion, variables)` (`src/api/graphql.ts`), el único `fetch` del menú:

- hace `POST /graphql` con `{ operationName, query, variables }` y `Content-Type: application/json`;
- revisa `errors` **aunque el HTTP sea 200** y rechaza con `ErrorApi(message, codigo)`, donde
  `codigo` es el `extensions.code`;
- valida `data` con el esquema Zod de la operación y, si no cumple, rechaza con `ErrorContrato`.

Las operaciones son constantes (`src/api/operaciones.ts`). Los valores del usuario viajan **solo en
`variables`**:

```graphql
query MenuProductos {
  productos { id tipo nombre precio tamanio variedad { nombre descripcion } }
}

mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}

query SeguirPedido($id: ID!) {
  pedido(id: $id) { id estado total mesa { numero } }
}
```

Ejemplo: el pedido del TP3 (mesa 4, dos expresos medianos de Colombia y un muffin) se envía con

```json
{ "input": { "mesaId": 4, "items": [ { "productoId": "5", "cantidad": 2 }, { "productoId": "19", "cantidad": 1 } ] } }
```

Reglas:

- El menú no pide `gramosCafe` y ninguna operación pide los ítems del pedido: solo se piden los
  campos que se muestran.
- `src/schemas/operaciones.ts` convierte la forma del SDL a la del dominio: `"5"` pasa a `5` y
  `EXPRESO` a `'expreso'`, y la pastelería llega con `tamanio` y `variedad` en `null`.
- El precio y el total salen de la API. El subtotal del carrito es solo orientativo, y el total
  confirmado es el de la respuesta.
- `pedido(id)` devuelve `null` si el pedido no existe, y el menú muestra «No encontramos el pedido.».
- Los mensajes de error se muestran como texto de React, nunca como HTML.

### Mesa desde el QR

`?mesa=N` con N entero entre 1 y 10. Si falta, tiene otro formato o está fuera de rango, el pedido es
para retirar en la barra y `input` no lleva `mesaId`.

## Estructura

```
src/
  api/          # graphql.ts (consultar, único fetch), operaciones.ts, cliente.ts
  components/   # SelectorCafe, Pasteleria, MenuProductos, EncabezadoMesa, Carrito, ConfirmacionPedido
  context/      # CarritoContext con useReducer
  domain/       # reglas puras: café, precio (formato), mesa, carrito, estado y variables del pedido
  schemas/      # Zod: dominio y una respuesta por operación GraphQL
  styles/       # Bootstrap personalizado con SASS
  test/         # unit, components, integration, MSW (graphql)
e2e/            # Playwright (pendiente de adaptar)
```
