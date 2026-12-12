# Plan de implementación: 019 · Cliente GraphQL del front y sitio migrado

**Rama**: `feature/019-front-cliente` | **Fecha**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

## Resumen

Se agrega `src/public/js/graphql.js` (IIFE, JS plano) con `window.consultar`, y se reescribe la capa de
datos de `src/public/js/app.js` para usar operaciones GraphQL constantes. `index.html` cambia en tres
lugares: el orden de los scripts, los formularios de pedido y reseña, y un login chico en la sección
de reseñas. El servidor y el SDL no cambian.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| II · TDD trazable | tests unitarios de `consultar` y tests estáticos del sitio en rojo → implementación en verde |
| III · Seguridad | `variables`, `textContent`, token CSRF, autorización en el servidor |
| IV · Dominio | precios y totales vienen de la API (`calcularPrecio()`), el front no recalcula |
| V · Front | un único `fetch`, operaciones con nombre, solo campos necesarios, errores sin perder estado |
| VI · Pirámide | unitario (`consultar`) + integración de assets (supertest) + E2E (022) |

## Estructura

```text
src/public/js/graphql.js           # NUEVO: consultar(operacion, variables)
src/public/js/app.js               # CAMBIA: operaciones GraphQL, login de reseñas
src/public/index.html              # CAMBIA: scripts, chips, mesa, reseñas, login
src/public/css/styles.css          # CAMBIA (si hace falta): estilos del bloque de sesión
tests/unit/graphql-cliente.test.ts # NUEVO: CA-1 a CA-6
tests/front-sitio.test.ts          # NUEVO: CA-7 a CA-10
package.json                       # CAMBIA: los dos tests nuevos en el script `test`
```

## Decisiones

**D1 · Contrato de `consultar`.** `consultar(operacion, variables)` devuelve una `Promise` que resuelve
con `data` y rechaza con un `Error` con `message` y `code`. Es el contrato que asume la 020 (D2). Se
expone en `window` porque el front es JS plano sin módulos (igual que `app.js` y `admin.js`).

**D2 · Token CSRF desde la cookie.** `crearSesion` setea la cookie `csrf` (legible por JS) al hacer
login, y `verificarCsrf` no exige token sin sesión. `consultar` lee la cookie en **cada** llamada (así
toma el token nuevo después del login) y lo manda en `X-CSRF-Token`. No hace falta pedir
`/api/csrf-token`. `logout` borra la cookie.

**D3 · Errores fuera del formato GraphQL.** `verificarCsrf` responde `403 { error }` antes de llegar a
Apollo. `consultar` lo convierte en un rechazo con ese texto y `code: 'FORBIDDEN'`. Una respuesta sin
`data` ni `errors` ni `error`, un JSON inválido o un fallo de red rechazan con «Error de conexión con
el servidor.» y `code: 'INTERNAL_SERVER_ERROR'`.

**D4 · Operaciones con nombre obligatorias.** `consultar` busca `^\s*(query|mutation)\s+[A-Za-z_]\w*`;
si no está, rechaza sin `fetch`. Así ninguna pantalla puede mandar operaciones anónimas (MSW y los logs
las identifican por nombre).

**D5 · Filtros.** Los chips pasan a valores del enum (`EXPRESO`, `FILTRADO`, `PASTELERIA`). El select
de origen va a `filtro.origen` y la búsqueda a `filtro.texto`. Los campos vacíos no se mandan. Se
conserva el debounce de 250 ms.

**D6 · Producto en el menú.** Se pide `id nombre tipo tamanio precio variedad { nombre }`. Se quita el
párrafo de descripción, porque `Producto` no tiene `descripcion`. El tipo se muestra con una etiqueta
legible («Espresso», «Filtrado», «Pastelería»).

**D7 · Pedido.** La mesa pasa a `<input type="number" min="1" step="1">` opcional: vacío → `mesaId:
null`. Se quita «Tu nombre», que no existe en el SDL. `productoId` viaja como string (es `ID`). Ante un
rechazo, el carrito queda intacto (ya era así; se mantiene).

**D8 · Reseñas con sesión.** Al cargar, `SesionSitio`. Sin sesión: `#form-login` (usuario y contraseña)
y `#form-resena` oculto (`hidden`). Con sesión: «Hola, usuario», «Salir» y el formulario sin el campo
autor. El textarea admite entre 1 y 500 caracteres y la puntuación va de 1 a 5 (007).

**D9 · Tests sin dependencias nuevas.** `graphql.js` se prueba en Node con `node:vm`: se ejecuta el
archivo en un contexto con `window`, `document.cookie` y un `fetch` falso, tipados sin `any`. El HTML y
`app.js` se prueban con supertest contra `app` (patrón de `tests/barra.test.ts` de la 020). La
interacción (CA-11 a CA-14) se verifica a mano y la cubre la E2E de la 022.

## Verificación

`npm run typecheck`, `npm run codegen` (sin diff), `npm test`, `npm run test:seguridad` y
`npm run check:security`. Manual con `npm run dev`:
1. Filtros por tipo, origen y texto; DevTools muestra un `POST /graphql` y ningún `/api/`.
2. Pedido mesa 4 (2 expresos medianos de Colombia + 1 muffin) → total $17.220; sin mesa → «para
   retirar»; mesa 999 → mensaje y carrito intacto.
3. Login como `cliente`, publicar `<b>hola</b>` → se ve como texto; Salir → vuelve el login.

## Riesgos

- La batería REST (`tests/*.test.ts`) no se toca: las rutas REST siguen hasta que se borren en otra
  spec.
- `admin.js` sigue con su `fetch` hasta la 021; el test de CA-8 revisa solo `graphql.js` y `app.js`.
- Si un `origen` con tilde no coincide en el servicio, el problema es de la 002, no del cliente.
