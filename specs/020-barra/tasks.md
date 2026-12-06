# Tareas: 020 — Pantalla de la barra

## Commit 1 — `spec: 020 barra`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar la consulta con dos alias.

## Commit 2 — `test: 020 barra (rojo)`

- [ ] `CA-1: anónimo y cliente no ven la cola; mozo la ve sin botones de transición`.
- [ ] `CA-2: una sola operación con limit 30 por estado trae ambos estados`.
- [ ] `CA-3: las tarjetas muestran mesa, ítems y hora`.
- [ ] `CA-4: solo se ofrecen transiciones válidas`.
- [ ] `CA-5: el refresco cada 10 s no se solapa`.
- [ ] `CA-6: un error conserva la lista`.
- [ ] `CA-7: la mutación actualiza y refresca`.
- [ ] `CA-8: barra.js no usa fetch directo`.
- [ ] `CA-9: E2E cliente crea, barista avanza a LISTO, con resetear y sembrar en beforeEach`.

## Commit 3 — `feat: 020 barra (verde)`

- [ ] Crear `barra.html` con `type="module"` y `barra.js` con `import` de `graphql.js`.
- [ ] Implementar la operación con alias.
- [ ] Implementar polling y transiciones.
- [ ] Servir la pantalla y ajustar la navegación.
- [ ] Poner en verde CA-1 a CA-9.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e`
- [ ] `Co-Authored-By` en los commits del agente.
