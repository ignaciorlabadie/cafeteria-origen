# Tareas: 014 — Costo por operación y paginación

## Commit 1 — `spec: 014 costo paginacion`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar costo 1000, default 20 y máximo 50.

## Commit 2 — `test: 014 costo paginacion (rojo)`

- [ ] `CA-1: una operación costosa devuelve TOO_MANY_REQUESTS`.
- [ ] `CA-2: el menú y la cola legítimos pasan`.
- [ ] `CA-3: sin limit devuelve hasta 20`.
- [ ] `CA-4: limit 50 pasa y 51 devuelve BAD_USER_INPUT`.
- [ ] `CA-5: limit 0, negativo, decimal o texto devuelve BAD_USER_INPUT`.
- [ ] `CA-6: offset pagina con orden estable`.
- [ ] `CA-7: el costo escala con limit`.
- [ ] `CA-8: los alias suman costo`.
- [ ] `CA-9: la paginación no rompe el presupuesto de 010`.
- [ ] `CA-10: GQL-04 detecta listas sin límite`.

## Commit 3 — `feat: 014 costo paginacion (verde)`

- [ ] Agregar `limit`/`offset` al SDL.
- [ ] Implementar `calcularCosto` y la regla.
- [ ] Aplicar paginación en los servicios.
- [ ] Agregar GQL-04.
- [ ] Poner en verde CA-1 a CA-10.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
