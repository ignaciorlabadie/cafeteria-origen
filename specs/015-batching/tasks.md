# Tareas: 015 — Batching deshabilitado

## Commit 1 — `spec: 015 batching`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el rechazo total del batching.

## Commit 2 — `test: 015 batching (rojo)`

- [ ] `CA-1: un body en arreglo devuelve BAD_USER_INPUT desde el middleware`.
- [ ] `CA-2: una operación simple funciona`.
- [ ] `CA-3: el rechazo por CSRF no ejecuta nada`.
- [ ] `CA-4: el error no filtra stack`.
- [ ] `CA-5: GQL-05 detecta batching habilitado o middleware faltante`.
- [ ] `CA-6: el E2E rechaza un lote y una operación simple sigue funcionando`.

## Commit 3 — `feat: 015 batching (verde)`

- [ ] Montar el middleware que rechaza arreglos antes de Apollo.
- [ ] Fijar `allowBatchedHttpRequests: false` como segunda barrera.
- [ ] Agregar GQL-05.
- [ ] Poner en verde CA-1 a CA-6.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e` (CA-6)
- [ ] `Co-Authored-By` en los commits del agente.
