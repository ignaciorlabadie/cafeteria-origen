# Tareas: 019 — Front del cliente y retiro de REST

## Commit 1 — `spec: 019 front cliente`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que solo quedan salud e imágenes como REST.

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

## Commit 3 — `feat: 019 front cliente (verde)`

- [ ] Crear `graphql.js`.
- [ ] Cambiar `index.html` a `<script type="module">` e importar `consultar`.
- [ ] Migrar `app.js` y agregar los esquemas Zod.
- [ ] Usar `tests/e2e/helpers.ts` y el `beforeEach` con `resetear` + `sembrar` (001/004).
- [ ] Migrar los tests del TP4 según la tabla de mapeo; justificar en el PR cualquier borrado.
- [ ] Retirar las rutas REST de negocio.
- [ ] Eliminar la columna `pedidos.mesa`.
- [ ] Renombrar la subida a `/api/admin/imagenes`.
- [ ] Actualizar `check-security.ts`.
- [ ] Poner en verde CA-1 a CA-10.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e`
- [ ] `Co-Authored-By` en los commits del agente.
