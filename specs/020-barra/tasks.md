---
description: "Tareas de la spec 020 · Cola de la barra (barra.html)"
---

# Tareas: 020 · Cola de la barra (`barra.html`)

Orden TDD: `test: 020 barra (rojo)` y `feat: 020 barra (verde)`.

## Fase 1: Test en rojo

- [ ] T001 Crear `tests/barra.test.ts` (supertest) y agregarlo al script `test` de `package.json`
- [ ] T002 [P] [US1] **CA-1**: `GET /barra.html` → 200, carga `/js/graphql.js` antes que
  `/js/barra.js`, tiene `#cola` y `#barra-feedback`, sin `<script>` inline
- [ ] T003 [P] [US1] **CA-2**: `GET /js/barra.js` → 200; contiene `ColaBarra`, los alias
  `pendientes:`/`enPreparacion:`, los campos mínimos y `cambiarEstadoPedido(id: $id, estado: $estado)`
- [ ] T004 [P] [US1] **CA-9**: `/js/barra.js` contiene `consultar(`, `textContent` y `setInterval`
  (10 000); **no** contiene `fetch(` ni `innerHTML`
- [ ] T005 Correr `npm test`, confirmar el rojo y commitear

## Fase 2: Implementación en verde

- [ ] T006 `src/public/barra.html`: estructura, `#cola`, `#barra-feedback`, scripts en orden, sin inline
- [ ] T007 `src/public/js/barra.js`: operaciones constantes (`SesionBarra`, `ColaBarra`,
  `AvanzarPedido`), gate por `yo.rol`, render con `textContent`, botones por estado/rol, mutación con
  `variables`, polling 10 s con `cargando`, errores a `#barra-feedback`
- [ ] T008 `src/public/css/styles.css`: estilos `.barra-*` reutilizando `.card`/`.badge`
- [ ] T009 [P] Enlace «Barra» en `admin.html` (y opcional en `index.html`)
- [ ] T010 Correr `npm run typecheck` y `npm test`; commitear el verde

## Fase 3: Cierre

- [ ] T011 [US2] [US3] **CA-3 a CA-8**: recorrido E2E con la 022 («barista ve la cola y la pasa a
  LISTO») + verificación manual (anon → aviso, mozo sin botones, refresco 10 s)
- [ ] T012 `REST-VS-GRAPHQL.md`: registrar «1 POST /graphql por refresco de la cola» (DevTools)

## Cobertura

| CA | Dónde se prueba | Tarea |
|---|---|---|
| CA-1, CA-2, CA-9 | `tests/barra.test.ts` (supertest, estático) | T002–T004 |
| CA-3, CA-4, CA-5, CA-6, CA-7, CA-8 | E2E 022 + manual | T011 |
