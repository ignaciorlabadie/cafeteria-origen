# Tareas: 017 — Sugerencias desactivadas en producción

## Commit 1 — `spec: 017 sugerencias`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el mensaje genérico.

## Commit 2 — `test: 017 sugerencias (rojo)`

- [ ] `CA-1: un campo inexistente no revela sugerencias en producción`.
- [ ] `CA-2: en desarrollo la sugerencia sigue`.
- [ ] `CA-3: no hay stack ni extensions.exception`.
- [ ] `CA-4: el mensaje de validación es fijo y no repite la entrada`.
- [ ] `CA-5: ninguna otra vía enumera tipos`.
- [ ] `CA-6: GQL-07 detecta la falta de sanitización en el plugin`.

## Commit 3 — `feat: 017 sugerencias (verde)`

- [ ] Implementar el formateo en `requestDidStart` → `willSendResponse`.
- [ ] Sanitizar mensajes de validación en producción.
- [ ] Eliminar `extensions.exception`.
- [ ] Agregar GQL-07.
- [ ] Poner en verde CA-1 a CA-6.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
