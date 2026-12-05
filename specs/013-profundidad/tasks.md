# Tareas: 013 — Límite de profundidad

## Commit 1 — `spec: 013 profundidad`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el máximo de 6.

## Commit 2 — `test: 013 profundidad (rojo)`

- [ ] `CA-1: profundidad 7 devuelve TOO_MANY_REQUESTS`.
- [ ] `CA-2: profundidad 6 se ejecuta`.
- [ ] `CA-3: el ciclo Pedido → Mesa → Pedido se bloquea`.
- [ ] `CA-4: los fragmentos cuentan para la profundidad`.
- [ ] `CA-5: los alias no reducen la profundidad`.
- [ ] `CA-6: la introspección de desarrollo no se bloquea`.
- [ ] `CA-7: GQL-03 detecta el límite faltante`.

## Commit 3 — `feat: 013 profundidad (verde)`

- [ ] Agregar `depthLimit(6)`.
- [ ] Mapear el error a `TOO_MANY_REQUESTS`.
- [ ] Agregar GQL-03.
- [ ] Poner en verde CA-1 a CA-7.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
