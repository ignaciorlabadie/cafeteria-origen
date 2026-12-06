# Tareas: 009 — Administración

## Commit 1 — `spec: 009 administracion`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el borrado lógico y la exclusión de pastelería en el reporte.

## Commit 2 — `test: 009 administracion (rojo)`

- [ ] `CA-1: la matriz de roles exige ADMIN`.
- [ ] `CA-2: usuarios no expone password ni hash`.
- [ ] `CA-3: cambiarRol actualiza el rol`.
- [ ] `CA-4: un rol inválido devuelve BAD_USER_INPUT`.
- [ ] `CA-5: un admin no puede cambiar su propio rol`.
- [ ] `CA-6: un usuario inexistente devuelve NOT_FOUND`.
- [ ] `CA-7: reportePorOrigen agrupa y suma con rango inclusivo`.
- [ ] `CA-8: fechas fuera de AAAA-MM-DD o invertidas devuelven BAD_USER_INPUT y hasta incluye el día completo`.
- [ ] `CA-9: probarConexion solo acepta la lista blanca, no usa shell y elige el flag por plataforma sin ping real`.
- [ ] `CA-10: no existe query de diagnóstico`.
- [ ] `CA-11: CRUD de productos con borrado lógico y nombre duplicado`.
- [ ] `CA-12: cambiarContrasena valida y guarda el hash`.
- [ ] `CA-13: los cinco reportes del panel devuelven lo mismo que el REST y exigen ADMIN`.

## Commit 3 — `feat: 009 administracion (verde)`

- [ ] Agregar las queries y mutaciones al SDL, incluidos los reportes del panel.
- [ ] Implementar `reportes.porOrigen` con fechas y `mesaId` parametrizados.
- [ ] Exponer `facturacion`, `masVendido`, `cantidadVendida`, `ticketPromedio` y `ventasPorVariedad`.
- [ ] Implementar el CRUD con borrado lógico.
- [ ] Implementar `probarConexion` con lista blanca, `shell: false` y runner inyectable.
- [ ] Implementar `cambiarContrasena` con el id de la sesión.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-13.

## Commit 4 — `refactor: 009 administracion` (opcional)

- [ ] Extraer el mapeo de los reportes (`Numerico` → `Int`/`Float`) a un helper.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
