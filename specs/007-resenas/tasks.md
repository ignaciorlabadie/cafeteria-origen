# Tareas: 007 — Reseñas

## Commit 1 — `spec: 007 resenas`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar que el autor sale de la sesión.

## Commit 2 — `test: 007 resenas (rojo)`

- [ ] `CA-1: resenas es pública y ordena de la más nueva a la más vieja`.
- [ ] `CA-2: crearResena sin sesión devuelve UNAUTHENTICATED`.
- [ ] `CA-3: texto de 1 y 500 se acepta; vacío y 501 se rechazan`.
- [ ] `CA-4: puntaje 1 y 5 se acepta; 0, 6, decimal y texto se rechazan`.
- [ ] `CA-5: el autor es el usuario de la sesión y no es un argumento`.
- [ ] `CA-6: texto, puntaje y creadaEn se persisten`.
- [ ] `CA-7: un payload XSS se guarda y devuelve literal`.
- [ ] `CA-8: un payload SQLi no altera la tabla`.

## Commit 3 — `feat: 007 resenas (verde)`

- [ ] Agregar `usuario_id` al DDL y a la migración.
- [ ] Agregar `Resena`, `resenas` y `crearResena`.
- [ ] Implementar autor desde el contexto y validación Zod.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-8.

## Commit 4 — `refactor: 007 resenas` (opcional)

- [ ] Extraer el mapeo `calificacion ↔ puntaje`.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
