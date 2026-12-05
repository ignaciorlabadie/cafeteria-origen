# Tareas: 018 — Tamaño de petición

## Commit 1 — `spec: 018 tamano`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar 100 KB para `/graphql`.

## Commit 2 — `test: 018 tamano (rojo)`

- [ ] `CA-1: una operación de menos de 100 KB funciona`.
- [ ] `CA-2: un body de 102 401 bytes devuelve TOO_MANY_REQUESTS`.
- [ ] `CA-3: un documento de 5 MB se rechaza sin parsear`.
- [ ] `CA-4: exactamente 102 400 bytes se acepta`.
- [ ] `CA-5: la subida de imágenes conserva sus validaciones y su límite`.
- [ ] `CA-6: el error de tamaño no refleja el body`.
- [ ] `CA-7: salud y rutas transitorias conservan su parser`.
- [ ] `CA-8: GQL-08 detecta el límite faltante`.
- [ ] `CA-9: el E2E rechaza un body de más de 102 400 bytes y una operación normal sigue`.

## Commit 3 — `feat: 018 tamano (verde)`

- [ ] Montar `express.json({ limit: '100kb' })` para `/graphql` antes de Apollo.
- [ ] Manejar `entity.too.large` con formato GraphQL.
- [ ] Conservar el parser de 8 MB y el límite de 2 MB de imágenes.
- [ ] Agregar GQL-08.
- [ ] Agregar el E2E `tests/e2e/tamano.spec.ts`.
- [ ] Poner en verde CA-1 a CA-9.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e` (CA-9)
- [ ] `Co-Authored-By` en los commits del agente.
