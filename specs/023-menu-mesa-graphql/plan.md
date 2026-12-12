# Plan de implementación: 023 · Menú de mesa (React del TP3) migrado a GraphQL

**Rama**: `feature/023-menu-mesa-graphql` | **Fecha**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

## Resumen

Se trae el menú de mesa del TP3 (Vite + React 19 + Zod 4 + MSW 2 + Vitest) a `menu-mesa/` y se
cambia su capa de red: un cliente GraphQL único, tres operaciones con nombre y un esquema Zod por
operación. Los componentes y el dominio del carrito casi no cambian: la conversión de la forma
GraphQL a la del dominio queda en `src/api/`.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| I · SDD | esta spec se aprueba en el PR antes que el código (commit `spec` primero) |
| II · TDD trazable | `chore` (import en verde con REST) → `test (rojo)` → `feat (verde)`; tests nombrados `CA-n` |
| III · Seguridad | variables, texto escapado, sin precios en el cliente, proxy sin reescribir `Host` |
| IV · Dominio | precio y total salen de la API; el front no recalcula |
| V · Front | un único `fetch`, operaciones constantes, solo los campos necesarios, errores sin perder el carrito |
| VI · Pirámide | unitarios (esquemas, mapeo, etiquetas), integración del cliente con MSW, componentes con MSW |

## Estructura

```text
menu-mesa/                              # NUEVO (import del TP3 en el commit chore)
├── package.json                        # propio; no toca la raíz
├── vite.config.ts                      # CAMBIA: proxy /graphql (changeOrigin: false)
└── src/
    ├── api/
    │   ├── graphql.ts                  # NUEVO: consultar(), ErrorApi, ErrorContrato (único fetch)
    │   ├── operaciones.ts              # NUEVO: MENU_PRODUCTOS, CREAR_PEDIDO, SEGUIR_PEDIDO
    │   └── cliente.ts                  # CAMBIA: getProductos/crearPedido/getPedido sobre consultar()
    ├── schemas/
    │   ├── operaciones.ts              # NUEVO: Zod de respuesta por operación + conversión al dominio
    │   ├── productoSchema.ts           # CAMBIA: dominio sin gramosCafe
    │   ├── pedidoSchema.ts             # CAMBIA: dominio { id, estado, total, mesa }
    │   └── error.ts                    # SE BORRA (formato REST { error })
    ├── domain/
    │   ├── estado.ts                   # NUEVO: etiquetaEstado()
    │   └── pedido.ts                   # CAMBIA: crearVariablesPedido() en lugar de crearCuerpoPedido()
    ├── components/ConfirmacionPedido.tsx  # CAMBIA: etiquetaEstado y «No encontramos el pedido.»
    └── test/
        ├── msw/handlers.graphql.ts     # NUEVO: graphql.link(...).query/mutation
        ├── msw/handlers.*.ts           # SE BORRAN (http REST)
        └── …                           # tests REST reemplazados por sus equivalentes GraphQL
.github/workflows/ci.yml                # CAMBIA: job «menu-mesa» (lint, build, test)
.dockerignore                           # CAMBIA: excluye menu-mesa/ de la imagen de la API
```

## Decisiones

**D1 · Carpeta propia.** El menú tiene otras dependencias (React, Vite, MSW) y su propio
`package-lock.json`. Se ubica en `menu-mesa/` para no tocar las dependencias de la raíz (regla 10 de
`AGENTS.md`). La raíz no lo ve: `tsconfig.json` incluye solo `src/`, `tests/` y `scripts/`, y Vitest
solo `tests/**`.

**D2 · Import en un commit `chore` separado.** Se copia el TP3 sin `node_modules`, `dist`,
`Dockerfile`, `nginx.conf` ni `.dockerignore`, con sus 138 tests en verde. Así el commit rojo y el
verde muestran solo la migración.

**D3 · Contrato de `consultar`.** `consultar<T>(operacion: Operacion<T>, variables)` hace
`POST /graphql` con `{ operationName, query, variables }`. Una `Operacion<T>` es
`{ nombre, documento, esquema: z.ZodType<T> }`. Resuelve con `data` ya validado, y rechaza con:

- `ErrorApi(message, codigo)` si hay `errors` (cualquier status HTTP);
- `ErrorApi('La API respondió con un error', 'HTTP_<status>')` si no es 2xx y no trae `errors`;
- `ErrorApi('No se pudo conectar con la API', 'SIN_CONEXION')` si falla la red;
- `ErrorContrato` si el JSON es inválido o `data` no cumple el esquema.

`ErrorApi` cambia `status: number` por `codigo: string`, porque en GraphQL el código de error
viaja en `extensions.code` y no en el status HTTP.

**D4 · Conversión al dominio en `schemas/operaciones.ts`.** El esquema de cada operación valida la forma
GraphQL y la transforma con Zod: `id` pasa de `"5"` (texto que sea un entero positivo) a `5`, y `tipo` de `EXPRESO` a `'expreso'`. Los
cafés exigen `tamanio` (`Pocillo` | `Mediano` | `Taza grande`) y `variedad`, y la pastelería los
recibe en `null`. Así el carrito, `cafe.ts` y los componentes siguen trabajando con ids numéricos.

**D5 · Dominio sin `gramosCafe`.** El menú no pide `gramosCafe`, así que el tipo `Producto` del
dominio lo pierde. Ningún componente lo usaba.

**D6 · Pedido del dominio.** `{ id: number, estado: EstadoPedido, total: number, mesa: number | null }`.
`ConfirmacionPedido` muestra `etiquetaEstado(estado)` y deja los textos en minúscula que ya usaba el TP3.

**D7 · `pedido(id)` nulo.** La 005 devuelve `null` para un id inexistente. `getPedido` lo convierte
en `ErrorApi('No encontramos el pedido.', 'NOT_FOUND')`, y la pantalla conserva los datos anteriores.

**D8 · Proxy de Vite.** `'/graphql': { target: 'http://localhost:3000', changeOrigin: false }`.
`verificarCsrf` compara `Origin` con `Host`. Con `changeOrigin: true` el `Host` pasaría a ser
`localhost:3000` y el `Origin` seguiría siendo `localhost:5173`, así que la API respondería 403.

**D9 · MSW.** `graphql.link('http://localhost:5173/graphql')` con handlers por nombre de operación.
`onUnhandledRequest: 'error'` se mantiene: una operación sin handler hace fallar el test. MSW 2 trae
`graphql` como dependencia, así que no se agregan dependencias.

**D10 · Tests REST reemplazados, no borrados sin más.** Los tests que verificaban el contrato REST
(`productosApi`, `pedidosApi`, `pedidoSchema`, `pedidoTypes`, `pedido`) se reemplazan por sus
equivalentes GraphQL en el commit rojo. En los tests de componentes e integración (`App`,
`confirmarPedido`, `MenuProductos`, `ConfirmacionPedido`) cambian solo los mocks, de `http` a
`graphql`, y las aserciones de lo que ve el usuario se mantienen. Cada cambio se justifica en el PR.

**D11 · CI y Docker.** Se suma un job `menu-mesa` al CI (`npm ci`, `lint`, `build`, `test` en
`menu-mesa/`) y se agrega `menu-mesa` a `.dockerignore`, para que la imagen de la API no lo copie. No se tocan
`docker-compose.yml` ni `Dockerfile`.

## Verificación

- `cd menu-mesa && npm ci && npm test`: rojo en el commit `test` y verde en el `feat`.
- `npm run lint` y `npm run build` (`tsc -b` estricto) en `menu-mesa/`.
- Raíz sin cambios: `npm run typecheck`, `npm test`, `npm run test:seguridad`, `npm run check:security`.
- Manual (cuando estén la 004 y la 005): API en `:3000`, `npm run dev` en `menu-mesa/`, abrir
  `/?mesa=4`, armar el pedido del TP3 y ver en DevTools un `POST /graphql` por acción.

## Riesgos

- Si la 004 o la 005 cambian la forma de `Pedido`, se ajustan el esquema de la operación y sus fixtures.
- Los E2E del TP3 (`menu-mesa/e2e/`) siguen apuntando al backend REST del TP3 hasta que se adapten
  en la 022, que define el entorno E2E (la T020 de esta spec se movió allá). No corren en `npm test`.
