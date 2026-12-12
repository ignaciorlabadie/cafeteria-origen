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
  «Error de conexión con el servidor.»
- [ ] T007 [P] [US1] **CA-6**: operación sin nombre → rechazo sin `fetch`
- [ ] T008 [P] [US2] **CA-7**: `GET /` carga `graphql.js` antes que `app.js`, sin `<script>` inline
- [ ] T009 [P] [US2] **CA-8**: `fetch(` en `graphql.js` y no en `app.js`
- [ ] T010 [P] [US2] **CA-9**: `app.js` usa `consultar(`, define las 7 operaciones con nombre; sin
  `innerHTML`, `/api/`, `${` ni `gramosCafe`
- [ ] T011 [P] [US2] **CA-10**: chips del enum, mesa `type="number"` sin `pedido-cliente`,
  `#form-login`, sin `resena-autor`
- [ ] T012 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación en verde

- [ ] T013 `src/public/js/graphql.js`: `window.consultar` (D1–D4)
- [ ] T014 `src/public/index.html`: orden de scripts, chips, mesa numérica sin nombre, login y reseña
  sin autor
- [ ] T015 `src/public/js/app.js`: operaciones constantes, catálogo, pedido, reseñas y sesión con
  `consultar` (D5–D8)
- [ ] T016 [P] `src/public/css/styles.css`: estilos del bloque de sesión, si hacen falta
- [ ] T017 Correr `npm run typecheck`, `npm test`, `npm run test:seguridad` y `npm run check:security`;
  commitear el verde

## Fase 3: Cierre

- [ ] T018 [US3] **CA-11 a CA-14**: verificación manual con `npm run dev` y DevTools (pasos de
  `plan.md`); el recorrido E2E lo suma la 022
- [ ] T019 `ROADMAP.md`: 019 mergeada y reparto actualizado; `USO-DE-IA.md` si hubo errores del agente

## Cobertura

| CA | Dónde se prueba | Tarea |
|---|---|---|
| CA-1 a CA-6 | `tests/unit/graphql-cliente.test.ts` (unitario, `node:vm`) | T002–T007 |
| CA-7 a CA-10 | `tests/front-sitio.test.ts` (supertest, estático) | T008–T011 |
| CA-11 a CA-14 | manual + E2E 022 | T018 |
