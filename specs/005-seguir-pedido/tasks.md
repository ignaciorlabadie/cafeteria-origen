# Tareas: 005 — Seguir un pedido

## Commit 1 — `spec: 005 seguir pedido`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que el subtotal es histórico y que `pedido(id)` es público.

## Commit 2 — `test: 005 seguir pedido (rojo)`

- [ ] `CA-1: un anónimo consulta un pedido por id`.
- [ ] `CA-2: un pedido inexistente devuelve NOT_FOUND`.
- [ ] `CA-3: un id no numérico, negativo, decimal o en notación 1e3 devuelve BAD_USER_INPUT`.
- [ ] `CA-4: los ítems traen producto, cantidad y subtotal`.
- [ ] `CA-5: un cambio de precio no altera el subtotal histórico`.
- [ ] `CA-6: un pedido sin mesa devuelve mesa null`.
- [ ] `CA-7: creadoEn es ISO 8601`.
- [ ] `CA-8: texto almacenado y payload SQLi no se ejecutan`.

## Commit 3 — `feat: 005 seguir pedido (verde)`

- [ ] Agregar `ItemPedido` y `Pedido.items`.
- [ ] Ajustar `obtenerConItems` para el precio histórico.
- [ ] Implementar `pedido(id)` validando el id con `/^[1-9]\d*$/` antes de convertirlo.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-8.

## Commit 4 — `refactor: 005 seguir pedido` (opcional)

- [ ] Extraer el mapeo de ítem a un helper compartido con 004.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
