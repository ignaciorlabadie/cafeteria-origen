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
- [ ] `CA-6: GQL-07 detecta la falta de sanitización en formatError`.
- [ ] Anotar en `SEGURIDAD-GRAPHQL.md` la observación de la falla (sugerencia `cambiarRol` en una
      rama local sin sanitizar).

## Commit 3 — `feat: 017 sugerencias (verde)`

- [ ] Verificar si `@apollo/server` 4.13.0 ofrece `hideSchemaDetailsFromClientErrors`; si existe,
      activarla con `entorno === 'production'`.
- [ ] Sanitizar mensajes de validación en producción dentro de `crearFormatError(entorno)` (001),
      sin pisar `TOO_MANY_REQUESTS`.
- [ ] Eliminar `extensions.exception` y `stacktrace`.
- [ ] Agregar GQL-07.
- [ ] Poner en verde CA-1 a CA-6.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
