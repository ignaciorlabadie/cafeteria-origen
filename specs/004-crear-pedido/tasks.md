# Tareas: 004 — Crear pedido

## Commit 1 — `spec: 004 crear pedido`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que `crearPedido` es público y que los ítems repetidos se permiten.

## Commit 2 — `test: 004 crear pedido (rojo)`

- [ ] `CA-1: el pedido de ejemplo da 17220 y PENDIENTE`.
- [ ] `CA-2: sin mesaId el pedido queda para la barra`.
- [ ] `CA-3: acepta 1 y 20 ítems y rechaza 0 y 21`.
- [ ] `CA-4: cantidad 0, -1, 21, decimal, texto o null devuelve BAD_USER_INPUT`.
- [ ] `CA-5: producto inexistente o inactivo devuelve BAD_USER_INPUT`.
- [ ] `CA-6: mesa inexistente devuelve BAD_USER_INPUT`.
- [ ] `CA-7: el total sale de calcularPrecio y el cliente no puede enviar precio`.
- [ ] `CA-8: si falla un ítem no queda ni pedido ni ítems`.
- [ ] `CA-9: ítems repetidos se aceptan y suman`.
- [ ] `CA-10: estado, total y creadoEn persisten; creadoEn es ISO`.
- [ ] `CA-11: mesas devuelve id y numero ordenados`.
- [ ] `CA-12: un anónimo puede pedir y una sesión guarda el cliente interno`.
- [ ] `CA-13: ids con payload SQLi no alteran la consulta`.
- [ ] `CA-14: sembrar deja datos deterministas y es idempotente`.

## Commit 3 — `feat: 004 crear pedido (verde)`

- [ ] Agregar tablas, columnas y backfill al DDL y la migración.
- [ ] Sembrar las mesas 1 a 12.
- [ ] Implementar `db.transaccion(fn)`.
- [ ] Implementar `pedidos.crear` y `listarMesas`.
- [ ] Agregar el SDL y los resolvers.
- [ ] En `schema.test.graphql`, quitar la declaración base `type Mutation { _vacio }` y dejar solo
      `extend type Mutation { resetear sembrar }`.
- [ ] Implementar `Mutation.sembrar` con usuarios, catálogo, mesas y pedidos de ejemplo.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-14.

## Commit 4 — `refactor: 004 crear pedido` (opcional)

- [ ] Extraer el mapeo de estados a un helper compartido con 006.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] Migración probada con PGlite y con el compose.
- [ ] `Co-Authored-By` en los commits del agente.
