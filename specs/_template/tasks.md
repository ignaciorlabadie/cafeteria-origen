# Tareas: NNN — Nombre

## Commit 1 — `spec: NNN nombre`

- [ ] Revisar y aprobar esta spec en un PR.
- [ ] Verificar que cada `CA-n` sea verificable.

## Commit 2 — `test: NNN nombre (rojo)`

- [ ] `tests/…`: `CA-1: …` (falla).
- [ ] `tests/…`: `CA-2: …` (falla).

## Commit 3 — `feat: NNN nombre (verde)`

- [ ] SDL actualizado y `npm run codegen` limpio.
- [ ] Resolver delgado implementado.
- [ ] Servicio y validación Zod implementados.
- [ ] Tests de `CA-1` a `CA-n` en verde.

## Commit 4 — `refactor: NNN nombre` (opcional)

- [ ] Sin cambio de comportamiento, con los tests en verde.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] Autorización probada con los cuatro roles cuando corresponda.
- [ ] `Co-Authored-By` en los commits del agente.
