# Tareas: 001 — Esquema base y endpoint GraphQL

## Commit 1 — `spec: 001 esquema base`

- [ ] Aprobar esta spec en un PR antes de escribir código.
- [ ] Confirmar que el SDL de 001 solo declara `Rol`, `Usuario` y `Query.yo`.

## Commit 2 — `test: 001 esquema base (rojo)`

- [ ] `tests/graphql/esquema.test.ts`: `CA-1: POST /graphql devuelve data para una operación nombrada` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-2: una mutación por GET responde 405 y no ejecuta` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-3: sin content-type JSON csrfPrevention rechaza con HTTP 400 y mensaje de Apollo` (falla).
- [ ] `tests/graphql/contexto.test.ts`: `CA-4: yo es null sin sesión y devuelve el usuario con sesión` (falla).
- [ ] `tests/graphql/errores.test.ts`: `CA-5: cada error de dominio conserva su extensions.code` (falla).
- [ ] `tests/graphql/errores.test.ts`: `CA-6: un error no previsto no filtra stack ni SQL` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-7: un documento inválido devuelve BAD_USER_INPUT` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-8: el schema generado compila y no hay tipos manuales` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-9: resetear y sembrar existen en test y no en producción` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-10: salud y subida de imágenes siguen disponibles` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-11: el nombre de la operación queda disponible para el log` (falla).
- [ ] `tests/e2e/csrf.spec.ts`: `CA-12: un POST text/plain sin preflight se rechaza y uno JSON se ejecuta` (falla).

## Commit 3 — `feat: 001 esquema base (verde)`

- [ ] Agregar `@graphql-tools/schema` a `dependencies` y `codegen` a los scripts.
- [ ] Actualizar `package.json`: `test` incluye `tests/graphql/**`; `test:seguridad` incluye
      `tests/seguridad-graphql/**`; `test:coverage` corre toda la suite.
- [ ] Crear `codegen.ts` y `src/graphql/generated/resolvers-types.ts`.
- [ ] Crear `schema.graphql` y `schema.test.graphql`.
- [ ] Crear `contexto.ts`, `errores.ts`, `servidor.ts` y `resolvers/`.
- [ ] Implementar el plugin de formateo en `requestDidStart` → `willSendResponse`; no usar
      `formatError` como opción del constructor.
- [ ] Implementar `yo`, `resetear` y el gancho de `sembrar`.
- [ ] Crear `playwright.config.ts` con `webServer`, `NODE_ENV=test`, `DB_DRIVER=pglite` y
      `SEED_*_PASSWORD`, y `tests/e2e/helpers.ts` con `reiniciarBase()`.
- [ ] Montar `expressMiddleware` en `app.ts` con `crearApp(entorno)`.
- [ ] Conservar `/api/salud`, `/api/admin/imagenes` y el resto de REST transitorio.
- [ ] Ejecutar `npm run codegen` y `npm run typecheck`.
- [ ] Poner en verde CA-1 a CA-12.

## Commit 4 — `refactor: 001 esquema base` (opcional)

- [ ] Extraer helpers de error si los resolvers repiten mapeos.
- [ ] Sin cambios de comportamiento.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `npm run test:e2e` (CA-12)
- [ ] `Co-Authored-By` en los commits del agente.
