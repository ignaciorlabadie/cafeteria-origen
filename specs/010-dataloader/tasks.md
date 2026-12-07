# Tareas: 010 — Sin N+1 con DataLoader

## Commit 1 — `spec: 010 dataloader`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el presupuesto: 4 consultas con `executeOperation` y 5 por HTTP con sesión.

## Commit 2 — `test: 010 dataloader (rojo)`

Infraestructura de test (va en este commit para que el rojo falle por la razón correcta):

- [ ] `tests/graphql/helpers/pedidos.ts`: `crearPedidosDePrueba(n)` crea n pedidos con 2 ítems y
      mesa, usando los servicios de 004.
- [ ] `src/graphql/loaders.ts`: esqueleto con la interfaz `Loaders` y `crearLoaders()` que lanza
      `Error('no implementado')`, para que los imports compilen.

Tests (cada nombre empieza con su criterio):

- [ ] `tests/graphql/loaders.test.ts`
  - [ ] `CA-2: productos y mesas repetidos se piden una vez`
  - [ ] `CA-3: 20 ítems de 5 productos hacen una sola consulta de productos`
  - [ ] `CA-5: Mesa.pedidos se resuelve en un solo lote con clave estable`
  - [ ] `CA-7: un id inexistente devuelve null y no rompe el lote`
- [ ] `tests/graphql/dataloader.test.ts`
  - [ ] `CA-1: 20 pedidos completos hacen exactamente 4 consultas, igual que 2 pedidos`
  - [ ] `CA-4: dos operaciones no comparten caché`
  - [ ] `CA-6: una mutación en la misma operación no devuelve datos viejos`
  - [ ] `CA-8: reiniciarContador permite un conteo reproducible`
- [ ] `tests/graphql/http/n+1.test.ts`
  - [ ] `CA-9: POST /graphql con 20 pedidos hace exactamente 5 consultas SQL, igual que con 2`
- [ ] Correr `npm test` y confirmar que los tests fallan **por el conteo o por "no
      implementado"**, no por imports ni por errores de tipos.

## Commit 3 — `feat: 010 dataloader (verde)`

- [ ] Implementar en `loaders.ts` `productoPorId`, `mesaPorId`, `itemsPorPedido` y
      `pedidosPorMesa` (con `cacheKeyFn` y agrupación por estado).
- [ ] `contexto.ts`: `loaders: crearLoaders()` en cada request.
- [ ] Resolvers: `Pedido.items`, `Pedido.mesa`, `ItemPedido.producto` y `Mesa.pedidos` (después de
      `exigirRol`).
- [ ] `crearPedido` y `cambiarEstadoPedido` llaman a `pedidosPorMesa.clearAll()` después de
      escribir.
- [ ] Poner en verde CA-1 a CA-9 sin modificar los tests.

## Commit 4 — `refactor: 010 dataloader` (opcional)

- [ ] Extraer un helper `consultaPorLote` para los loaders por id.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
