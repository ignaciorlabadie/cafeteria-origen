# Tareas: 006 — Cola de la barra y transiciones de estado

## Commit 1 — `spec: 006 cola transiciones`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que CANCELADO solo sale de PENDIENTE.

## Commit 2 — `test: 006 cola transiciones (rojo)`

- [ ] `CA-1: anónimo UNAUTHENTICATED, cliente FORBIDDEN, MOZO solo lee y BARISTA/ADMIN cambian estado`.
- [ ] `CA-2: pedidos filtra por estado y mesa con orden estable`.
- [ ] `CA-3: Mesa.pedidos exige rol en el campo`.
- [ ] `CA-4: cada transición válida actualiza el estado`.
- [ ] `CA-5: las transiciones inválidas devuelven BAD_USER_INPUT y no escriben`.
- [ ] `CA-6: un pedido inexistente devuelve NOT_FOUND`.
- [ ] `CA-7: un estado fuera del enum devuelve BAD_USER_INPUT`.
- [ ] `CA-8: la segunda transición desde un estado ya cambiado no se aplica (UPDATE condicional)`.
- [ ] `CA-9: cancelar conserva pedido, ítems y total`.
- [ ] `CA-10: el estado abierto se migra a PENDIENTE`.

## Commit 3 — `feat: 006 cola transiciones (verde)`

- [ ] Agregar `pedidos`, `Mesa.pedidos` y `cambiarEstadoPedido` al SDL.
- [ ] Implementar `TRANSICIONES` y `cambiarEstado` con `AND estado = $3`.
- [ ] Implementar `listar` con filtros parametrizados.
- [ ] Aplicar `exigirRol` (de 001) en los tres puntos: `pedidos` y `Mesa.pedidos` con
      BARISTA/MOZO/ADMIN, `cambiarEstadoPedido` con BARISTA/ADMIN.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-10.

## Commit 4 — `refactor: 006 cola transiciones` (opcional)

- [ ] Compartir el mapeo de estados con 004.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
