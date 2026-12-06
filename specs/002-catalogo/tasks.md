# Tareas: 002 — Catálogo con filtros

## Commit 1 — `spec: 002 catalogo`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar los nombres `origen`, `texto`, `precioMax` y `tamanio`/`gramosCafe`.

## Commit 2 — `test: 002 catalogo (rojo)`

- [ ] `CA-1: productos sin filtro devuelve los 20 activos con tipo en el enum`.
- [ ] `CA-2: filtra por tipo y rechaza un enum inválido`.
- [ ] `CA-3: filtra por origen y devuelve vacío para uno desconocido`.
- [ ] `CA-4: filtra por texto, escapa comodines y recorta`.
- [ ] `CA-5: filtra por precio máximo y rechaza negativos`.
- [ ] `CA-6: combina filtros con AND`.
- [ ] `CA-7: producto existente, inexistente e inválido`.
- [ ] `CA-8: un payload SQLi no altera la consulta`.
- [ ] `CA-9: excluye inactivos y ordena de forma estable`.
- [ ] `CA-10: variedad con nombre y descripción; null en pastelería`.

## Commit 3 — `feat: 002 catalogo (verde)`

- [ ] Agregar el fragmento SDL.
- [ ] Extender `FiltrosCatalogo` y la consulta parametrizada; filtrar `precioMax` en el servicio
      sobre el precio de `calcularPrecio()` (014 pagina después de este filtro).
- [ ] Mapear el tipo de la base (`espresso`, `filtrado`, `pasteleria`) al enum `TipoProducto`.
- [ ] Implementar `productos`, `producto`, `Producto.variedad` y `Producto.precio`.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-10.

## Commit 4 — `refactor: 002 catalogo` (opcional)

- [ ] Unificar el mapeo de `tipo` entre REST y GraphQL.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
