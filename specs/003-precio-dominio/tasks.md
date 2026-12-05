# Tareas: 003 — Precio del dominio

## Commit 1 — `spec: 003 precio dominio`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que el precio histórico se cubre en 005, no acá.

## Commit 2 — `test: 003 precio dominio (rojo)`

- [ ] `CA-1: el espresso mediano de Colombia vale 7360`.
- [ ] `CA-2: el muffin vale 2500 y la torta 4200`.
- [ ] `CA-3: los 20 precios coinciden con calcularPrecio()`.
- [ ] `CA-4: el resolver de precio no recalcula ni llama a la fórmula`.
- [ ] `CA-5: precio no es un argumento ni un campo de entrada`.
- [ ] `CA-6: un cambio de precio en la base se refleja en la próxima consulta`.

## Commit 3 — `feat: 003 precio dominio (verde)`

- [ ] Ajustar `Producto.precio` si hizo falta.
- [ ] Verificar que el servicio calcula una sola vez por producto.
- [ ] Poner en verde CA-1 a CA-6.

## Commit 4 — `refactor: 003 precio dominio` (opcional)

- [ ] Extraer un helper de comparación de precios para los tests.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
