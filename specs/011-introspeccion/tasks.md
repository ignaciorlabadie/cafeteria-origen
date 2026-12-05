# Tareas: 011 — Introspección cerrada en producción

## Commit 1 — `spec: 011 introspeccion`

- [ ] Aprobar esta spec en un PR.

## Commit 2 — `test: 011 introspeccion (rojo)`

- [ ] `CA-1: __schema se rechaza con NODE_ENV=production`.
- [ ] `CA-2: __schema funciona en development y test`.
- [ ] `CA-3: no hay landing ni ruta que sirva el SDL`.
- [ ] `CA-4: el error no filtra stack ni tipos internos`.
- [ ] `CA-5: GQL-01 detecta una introspección no condicionada`.

## Commit 3 — `feat: 011 introspeccion (verde)`

- [ ] Atar `introspection` a `NODE_ENV`.
- [ ] Quitar las landings.
- [ ] Agregar GQL-01 a `check-security.ts`.
- [ ] Poner en verde CA-1 a CA-5.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
