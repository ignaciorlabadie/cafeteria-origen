# Tareas: 016 — Autorización por campo

## Commit 1 — `spec: 016 autorizacion campo`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar la matriz de roles.

## Commit 2 — `test: 016 autorizacion campo (rojo)`

- [ ] `CA-1: pedido(id) público con ítems, total y mesa`.
- [ ] `CA-2: pedido { mesa { pedidos } } devuelve FORBIDDEN y no filtra pedidos`.
- [ ] `CA-3: el personal accede a Mesa.pedidos`.
- [ ] `CA-4: la matriz de cuatro contextos se cumple`.
- [ ] `CA-5: el rechazo no distingue recurso existente de inexistente`.
- [ ] `CA-6: crearResena sin sesión devuelve UNAUTHENTICATED`.
- [ ] `CA-7: crearPedido funciona sin sesión`.
- [ ] `CA-8: GQL-06 detecta campos sin control de rol`.

## Commit 3 — `feat: 016 autorizacion campo (verde)`

- [ ] Implementar `exigirRol` y `exigirSesion`.
- [ ] Migrar 006 y 009 al helper.
- [ ] Aplicarlo en `Mesa.pedidos` y en cada resolver sensible.
- [ ] Agregar GQL-06.
- [ ] Poner en verde CA-1 a CA-8.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
