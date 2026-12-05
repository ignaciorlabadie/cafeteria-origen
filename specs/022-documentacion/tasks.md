# Tareas: 022 — Documentación y cierre

## Commit 1 — `spec: 022 documentacion`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el formato de las reflexiones y de la bitácora de IA.
- [ ] Confirmar que la documentación se completa con evidencia de 001–021, no antes.
- [ ] Dejar las plantillas iniciales de `SEGURIDAD-GRAPHQL.md`, `REST-VS-GRAPHQL.md`,
      `USO-DE-IA.md` y `docs/sesiones/` con la estructura y los placeholders; se completan en el
      Commit 3.

## Commit 2 — `test: 022 documentacion (rojo)`

- [ ] `tests/docs.test.ts`: `CA-1: SEGURIDAD-GRAPHQL.md tiene 8 reflexiones con las 4 secciones`.
- [ ] `tests/docs.test.ts`: `CA-2: REST-VS-GRAPHQL.md cubre caché, códigos, subida y antes/después`.
- [ ] `tests/docs.test.ts`: `CA-3: USO-DE-IA.md tiene al menos 5 entradas y 2 de las fallas 25–32`.
- [ ] `tests/docs.test.ts`: `CA-4: docs/sesiones/ tiene al menos 3 sesiones y un índice`.
- [ ] `tests/docs.test.ts`: `CA-5: el README tiene levantamiento, tests, esquema, ejemplos y video`.
- [ ] `tests/docs.test.ts`: `CA-7: ci.yml ejecuta test:e2e`.
- [ ] `tests/docs.test.ts`: `CA-8: los enlaces internos resuelven`.

## Commit 3 — `feat: 022 documentacion (verde)`

- [ ] Completar `SEGURIDAD-GRAPHQL.md` con las fallas 25 a 32.
- [ ] Medir la pantalla de pedidos con DevTools antes y después y escribir `REST-VS-GRAPHQL.md`.
- [ ] Completar `USO-DE-IA.md` con al menos 5 entradas reales.
- [ ] Exportar las tres sesiones y escribir `docs/sesiones/README.md`.
- [ ] Actualizar el README con esquema final, un ejemplo por operación y el video.
- [ ] Agregar el job de E2E a `.github/workflows/ci.yml`.
- [ ] Poner en verde CA-1 a CA-8.

## Commit 4 — `refactor: 022 documentacion` (opcional)

- [ ] Unificar enlaces y nombres de secciones.
- [ ] Revisar que no haya tokens, cookies ni datos personales.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e`
- [ ] Revisión manual del video (CA-6)
- [ ] `Co-Authored-By` en los commits del agente.
