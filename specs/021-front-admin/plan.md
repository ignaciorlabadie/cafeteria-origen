# Plan de implementación: 021 · Panel de administración sobre GraphQL

**Rama**: `feature/021-front-admin` | **Fecha**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Resumen

Se reescribe `admin.js` sobre `consultar` (019) y se agrega `subirImagen` a `graphql.js` para la
única ruta REST. `admin.html` pierde los formularios de funciones que el esquema no tiene. El panel
se carga con una sola operación (`PanelAdmin`). Sin cambios en el servidor.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| I · SDD | esta spec se aprueba en PR antes del código |
| II · TDD trazable | `tests/front-admin.test.ts` y `tests/unit/subir-imagen.test.ts` (rojo) → código (verde); `e2e/admin.spec.ts` |
| III · Seguridad | variables, `textContent`, CSRF en las dos funciones del cliente, autorización en el servidor |
| IV · Dominio | transiciones, roles y totales los decide la API; el front no recalcula precios |
| V · Front | un único archivo con `fetch` (`graphql.js`), operaciones constantes, solo los campos que se muestran |
| VI · Pirámide | unitario (`subirImagen` con `node:vm`), integración estática (supertest + validación contra el SDL), E2E |

## Estructura

```text
src/public/admin.html            # CAMBIA: sin formularios de producto, contraseña ni diagnóstico; feedbacks nuevos
src/public/js/admin.js           # REESCRITO: consultar + subirImagen
src/public/js/graphql.js         # CAMBIA: agrega window.subirImagen (REST de imágenes)
tests/front-admin.test.ts        # NUEVO: CA-1, CA-2, CA-3 (npm test)
tests/unit/subir-imagen.test.ts  # NUEVO: CA-14 (npm test)
e2e/admin.spec.ts                # NUEVO: CA-4 a CA-13, CA-15 (npm run test:e2e)
```

## Decisiones

**D1 · `subirImagen` vive en `graphql.js`.** El enunciado dice que ningún otro archivo hace `fetch`;
la subida sigue siendo REST, así que el cliente único expone dos funciones: `consultar` (GraphQL) y
`subirImagen(nombre, contenidoBase64)` (REST). Reutiliza `leerCookie('csrf')`, `errorConCodigo` y la
tabla `CODIGO_POR_ESTADO`.

**D2 · Una operación para todo el panel.**

```graphql
query PanelAdmin($limitePedidos: Int, $limiteProductos: Int, $limiteUsuarios: Int) {
  pedidos(limit: $limitePedidos) { id estado total creadoEn mesa { numero } }
  productos(limit: $limiteProductos) { id nombre tipo precio variedad { nombre } }
  reportePorOrigen { origen unidades facturado }
  usuarios(limit: $limiteUsuarios) { id usuario rol }
}
```

Con variables `{ limitePedidos: 50, limiteProductos: 100, limiteUsuarios: 50 }`. Reemplaza las 10
peticiones REST de la carga del TP4. El filtro por fechas usa `ReportePanel($desde, $hasta)`.

**D3 · Gate por rol.** `SesionPanel` (`yo { usuario rol }`) al cargar y `LoginPanel` al enviar el
formulario. Si `rol` es `ADMIN` se muestra el panel y se envía `PanelAdmin`; si no, la vista
`#vista-sin-permiso` con el enlace a la barra. Es comodidad: el servidor controla igual.

**D4 · Selectores sin reglas.** El selector de estado ofrece los cinco valores de `EstadoPedido` y el
de rol los cuatro de `Rol`. El servidor decide (006, 009). Ante un error se muestra el `message` y se
vuelve a pedir `PanelAdmin`, así el selector vuelve al valor real.

**D5 · KPIs.** Se suman `facturado` y `unidades` de las filas de `reportePorOrigen` y se elige el
origen con más unidades. Es una suma de totales que calculó el servidor, no un cálculo de precios.

**D6 · Tests estáticos contra el SDL.** `tests/front-admin.test.ts` extrae cada `var NOMBRE = '…' +
'…';` de `admin.js`, une los literales, la parsea con `graphql` y la valida con
`validate(buildSchema(schema.graphql), documento)`. Después recorre el AST: todo `Argument` tiene que
ser `Variable`. No hace falta navegador ni dependencias nuevas.

**D7 · E2E.** `e2e/admin.spec.ts` usa el servidor y los helpers de la 022. Los pedidos los arma un
cliente desde el sitio (como en `barra.spec.ts`); el login es por `admin.html`.

**D8 · Sin dependencias nuevas.** JS plano con IIFE, como el resto de `src/public/js`.

## Riesgos y verificación

- Costo de `PanelAdmin`: se verifica en el E2E (si superara 10 000 el panel mostraría el error de la
  falla 28 y CA-6 fallaría).
- `admin.html` también es la puerta de la barra: CA-5 cubre que la barista llegue a `/barra.html`.
- Verificación: `npm run typecheck`, `npm test`, `npm run test:seguridad`, `npm run check:security` y
  `npm run test:e2e`.
