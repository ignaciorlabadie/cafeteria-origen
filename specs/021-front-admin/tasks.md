# Tareas: 021 — Panel de administración

## Commit 1 — `spec: 021 front admin`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que la subida es la única llamada REST.

## Commit 2 — `test: 021 front admin (rojo)`

- [ ] `CA-1: solo graphql.js hace fetch, salvo la subida`.
- [ ] `CA-2: usuarios y roles con errores pintados con textContent`.
- [ ] `CA-3: reportes y pedidos del panel usan GraphQL y conservan la información del TP4`.
- [ ] `CA-4: probar conexión muestra solo el booleano`.
- [ ] `CA-5: CRUD de productos sin enviar precio`.
- [ ] `CA-6: cambio de contraseña valida la longitud`.
- [ ] `CA-7: la subida usa CSRF y las validaciones del TP4`.
- [ ] `CA-8: UNAUTHENTICATED redirige y FORBIDDEN no cierra sesión`.
- [ ] `CA-9: no hay fetch ni XHR fuera del módulo y la subida`.
- [ ] `CA-10: E2E del recorrido admin con resetear y sembrar en beforeEach`.

## Commit 3 — `feat: 021 front admin (verde)`

- [ ] Migrar `admin.js` a `graphql.js`.
- [ ] Cambiar `admin.html` a `<script type="module">` e importar `consultar`.
- [ ] Implementar usuarios, roles, reportes, pedidos y conexión.
- [ ] Implementar CRUD y cambio de contraseña.
- [ ] Conservar la subida REST con CSRF.
- [ ] Poner en verde CA-1 a CA-10.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e`
- [ ] `Co-Authored-By` en los commits del agente.
