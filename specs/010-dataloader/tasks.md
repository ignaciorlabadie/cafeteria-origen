# Tareas: 010 — Sin N+1 con DataLoader

## Commit 1 — `spec: 010 dataloader`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el presupuesto de 6 consultas.

## Commit 2 — `test: 010 dataloader (rojo)`

- [ ] `CA-1: 20 pedidos completos hacen como máximo 6 consultas`.
- [ ] `CA-2: productos y mesas repetidos se piden una vez`.
- [ ] `CA-3: 20 ítems de 5 productos hacen una sola consulta de productos`.
- [ ] `CA-4: dos requests no comparten caché`.
- [ ] `CA-5: Mesa.pedidos se resuelve en un solo lote`.
- [ ] `CA-6: una mutación en la misma operación no devuelve datos viejos`.
- [ ] `CA-7: un id inexistente devuelve null y no rompe el lote`.
- [ ] `CA-8: reiniciarContador permite un conteo reproducible`.
- [ ] `CA-9: E2E con 20 pedidos cuenta como máximo 6 consultas SQL`.

## Commit 3 — `feat: 010 dataloader (verde)`

- [ ] Crear `loaders.ts` con los cuatro loaders.
- [ ] Crear los loaders en el contexto por request.
- [ ] Conectar los resolvers de relación.
- [ ] Ajustar el presupuesto si el contexto suma una consulta.
- [ ] Agregar el E2E `tests/e2e/n+1.spec.ts` con `resetear` + `sembrar` y `contarConsultas()`.
- [ ] Poner en verde CA-1 a CA-9.

## Commit 4 — `refactor: 010 dataloader` (opcional)

- [ ] Extraer un helper `consultaPorLote`.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e` (CA-9)
- [ ] `Co-Authored-By` en los commits del agente.
