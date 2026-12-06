# Tareas: 019 — Front del cliente y retiro de REST

## Commit 1 — `spec: 019 front cliente`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que solo quedan salud e imágenes como REST.
- [ ] Confirmar que la medición REST de `REST-VS-GRAPHQL.md` (tarea adelantada de 022) ya está
      hecha: después de esta spec el REST deja de existir.

## Commit 2 — `test: 019 front cliente (rojo)`

- [ ] `CA-1: solo graphql.js hace fetch y expone consultar`.
- [ ] `CA-2: las operaciones tienen nombre y usan variables`.
- [ ] `CA-3: el menú pide solo los campos necesarios`.
- [ ] `CA-4: errors con HTTP 200 se muestran y conservan el carrito`.
- [ ] `CA-5: las respuestas se validan con Zod`.
- [ ] `CA-6: no quedan llamadas REST de negocio`.
- [ ] `CA-7: el seguimiento usa query Pedido y maneja NOT_FOUND`.
- [ ] `CA-8: las rutas REST retiradas responden 404`.
- [ ] `CA-9: la subida lee el token CSRF de la cookie`.
- [ ] `CA-10: el E2E arma y envía un pedido con resetear y sembrar en beforeEach`.
- [ ] `CA-11: la batería de seguridad del TP4 (fallas 1–24) pasa contra /graphql y la subida`.

## Commit 3 — `feat: 019 front cliente (verde)`

- [ ] Crear `graphql.js` (sin header CSRF: `/graphql` está exento del double-submit).
- [ ] Cambiar `index.html` a `<script type="module">` e importar `consultar`.
- [ ] Migrar `app.js` y agregar los esquemas Zod.
- [ ] Crear `playwright.config.ts` y `tests/e2e/helpers.ts` con el `beforeEach` de `resetear` +
      `sembrar` (001/004).
- [ ] Migrar los tests funcionales del TP4 según la tabla de mapeo; justificar en el PR cualquier
      borrado.
- [ ] Migrar la batería de seguridad del TP4 a `tests/seguridad-graphql/tp4/**` **antes** de retirar
      las rutas REST.
- [ ] Retirar las rutas REST de negocio.
- [ ] Eliminar la columna `pedidos.mesa`.
- [ ] Renombrar la subida a `/api/admin/imagenes`.
- [ ] Actualizar `check-security.ts`.
- [ ] Poner en verde CA-1 a CA-11.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e`
- [ ] `Co-Authored-By` en los commits del agente.
