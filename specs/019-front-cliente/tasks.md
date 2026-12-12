---
description: "Tareas de la spec 019 · Cliente GraphQL del front y sitio migrado"
---

# Tareas: 019 · Cliente GraphQL del front (`graphql.js`) y sitio migrado

Orden TDD: `test: 019 front cliente (rojo)` y `feat: 019 front cliente (verde)`.

## Fase 1: Test en rojo

- [ ] T001 Crear `tests/unit/graphql-cliente.test.ts` (carga `src/public/js/graphql.js` con `node:vm`,
  `fetch` falso) y `tests/front-sitio.test.ts` (supertest); agregarlos al script `test`
- [ ] T002 [P] [US1] **CA-1**: un `fetch` a `/graphql`, `POST`, `credentials`, JSON, cuerpo
  `{ query, variables }` (y `{}` sin variables)
- [ ] T003 [P] [US1] **CA-2**: `X-CSRF-Token` con la cookie `csrf`; sin cookie, sin header
- [ ] T004 [P] [US1] **CA-3**: resuelve con `data`
- [ ] T005 [P] [US1] **CA-4**: con `errors` y HTTP 200, rechaza con `message` y `code`
- [ ] T006 [P] [US1] **CA-5**: 403 `{ error }` → ese texto y `FORBIDDEN`; red caída o no JSON →
  «Error de conexión con el servidor.» y `INTERNAL_SERVER_ERROR`
- [ ] T007 [P] [US1] **CA-6**: operación sin nombre → rechazo sin `fetch`
- [ ] T008 [P] [US2] **CA-7**: `GET /` carga `graphql.js` antes que `app.js`, sin `<script>` inline
- [ ] T009 [P] [US2] **CA-8**: `fetch(` en `graphql.js` y no en `app.js`
- [ ] T010 [P] [US2] **CA-9**: `app.js` usa `consultar(`, define las 7 operaciones con nombre y la
  selección exacta de `CatalogoSitio`; sin `innerHTML`, `/api/`, `${` ni `gramosCafe`
- [ ] T011 [P] [US2] **CA-10**: chips del enum, mesa `type="number"` sin `pedido-cliente`,
  `#form-login` y `#login-feedback`, sin `resena-autor`
- [ ] T012 [P] [US2] **CA-15**: `index.html` sin `resumen-total`; `app.js` sin multiplicaciones con
  `precio`
- [ ] T013 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación en verde

- [ ] T014 `src/public/js/graphql.js`: `window.consultar` (D1–D4)
- [ ] T015 `src/public/index.html`: orden de scripts, chips, mesa numérica sin nombre, resumen sin
  total, login con `#login-feedback` y reseña sin autor
- [ ] T016 `src/public/js/app.js`: operaciones constantes, catálogo, pedido (carrito sin totales,
  carrito vacío sin `POST`), reseñas y sesión con `consultar` (D5–D8)
- [ ] T017 [P] `src/public/css/styles.css`: estilos del bloque de sesión, si hacen falta
- [ ] T018 Correr `npm run typecheck`, `npm test`, `npm run test:seguridad` y `npm run check:security`;
  commitear el verde

## Fase 3: Cierre

- [ ] T019 [US3] **CA-11 a CA-14**: verificación manual con `npm run dev` y DevTools (pasos de
  `plan.md`)
- [ ] T020 `ROADMAP.md`: 019 mergeada, reparto actualizado y, en la fila de la 022, «incluye tests
  `019 CA-11` a `019 CA-14`»; `USO-DE-IA.md` si hubo errores del agente

## Cobertura

| CA | Dónde se prueba | Tarea |
|---|---|---|
| CA-1 a CA-6 | `tests/unit/graphql-cliente.test.ts` (unitario, `node:vm`) | T002–T007 |
| CA-7 a CA-10, CA-15 | `tests/front-sitio.test.ts` (supertest, estático) | T008–T012 |
| CA-11 a CA-14 | manual ahora; tests `019 CA-n` en la E2E de la 022 | T019, T020 |
