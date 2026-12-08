# Plan de implementación: 020 · Cola de la barra (`barra.html`)

**Rama**: `feature/020-barra` | **Fecha**: 2026-12-08 | **Spec**: [spec.md](./spec.md)

## Resumen

Página nueva para el personal. En una sola operación GraphQL trae los pedidos `PENDIENTE` y
`EN_PREPARACION` con mesa e ítems, los pinta con `textContent` y permite avanzarlos con
`cambiarEstadoPedido`. Se refresca cada 10 s. Es HTML + JS plano, igual que el front actual.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| II · TDD trazable | test estático en rojo (CA-1, CA-2, CA-9) → `barra.html` + `barra.js` en verde; CA-3 a CA-8 los cubre la E2E de la 022 |
| III · Seguridad | valores en `variables`, salida con `textContent`, autorización en el servidor (006/016) |
| IV · Dominio | las transiciones y los roles son del servidor; la página no reimplementa reglas |
| V · Front | un único `fetch` (019), operaciones constantes, solo campos necesarios, errores con `textContent` |
| VI · Pirámide | test de integración de assets (supertest) + E2E (022) |

## Estructura

```text
src/public/barra.html          # NUEVO: estructura, #cola, #barra-feedback, scripts
src/public/js/barra.js         # NUEVO: consultar, render, botones, polling
src/public/css/styles.css      # CAMBIA: estilos .barra-*
tests/barra.test.ts            # NUEVO: CA-1, CA-2, CA-9 (npm test)
```

Sin cambios en el servidor ni en el SDL. Enlace «Barra» en `admin.html` opcional.

## Decisiones

**D1 · Una sola operación.** `ColaBarra` usa dos alias sobre `pedidos` con `estado` distinto; así una
sola petición trae las dos columnas de la cola. Dos llamadas separadas serían dos POST.

**D2 · Contrato de `consultar` (019).** Resuelve con `data` y rechaza con `Error(message =
errors[0].message)` aunque el HTTP sea 200. `barra.js` usa `.then/.catch` (o `async/await`) y en el
`catch` escribe `error.message` con `textContent`.

**D3 · Gate de sesión.** Al cargar: `SesionBarra` (`yo { rol }`). Si `rol` ∈ {BARISTA, MOZO, ADMIN},
se consulta la cola y arranca el polling; si no, aviso con enlace a `/admin.html` y no se consulta.

**D4 · Botones por estado y rol.** `PENDIENTE → EN_PREPARACION` («Empezar»), `EN_PREPARACION → LISTO`
(«Listo»). Se generan solo para BARISTA/ADMIN; el mozo ve la cola sin botones. Mientras la mutación
responde, el botón se deshabilita.

**D5 · Refresco.** `setInterval(actualizar, 10000)` con bandera `cargando`. Tras una mutación exitosa se
llama a `actualizar()` de inmediato, sin esperar los 10 s.

**D6 · Salida segura.** Se copian los helpers `elemento/clase/texto` de `app.js` y `admin.js`
(`textContent`, `createElement`); prohibido `innerHTML`.

**D7 · Tests.** `tests/barra.test.ts` (supertest contra `app`) pide `/barra.html` y `/js/barra.js` y
verifica CA-1, CA-2 y CA-9; es el rojo/verde de esta spec. La interacción real (CA-3 a CA-8) la cubre
la E2E de la 022 (recorrido «barista ve la cola y la pasa a LISTO»); mientras tanto se verifica a mano.
Se marca como dependencia en `tasks.md`, igual que la 005 con la 006.

**D8 · Sin dependencias nuevas.** JS plano con IIFE, como el resto de `src/public/js`.

## Verificación

`npm run typecheck`, `npm test` (incluye `tests/barra.test.ts`), y `npm run test:e2e` cuando la 022
exista. Manual: sin sesión → aviso; login barista → cola; «Empezar»/«Listo»; esperar 10 s y ver el
refresco; DevTools → un `POST /graphql` por refresco.

## Riesgos

- Si la 019 cambia el contrato de `consultar`, se ajusta solo el `catch` de `barra.js`.
- Un pedido que cambia de estado entre el render y el clic devuelve `BAD_USER_INPUT`; se muestra y se
  refresca (CA-7).
- El polling debe guardarse contra solapamientos para no multiplicar peticiones (CA-8).
