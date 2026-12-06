# Tareas: 001 — Esquema base y endpoint GraphQL

## Commit 1 — `spec: 001 esquema base`

- [ ] Aprobar esta spec en un PR antes de escribir código.
- [ ] Confirmar que el SDL de 001 solo declara `Rol`, `Usuario` y `Query.yo` (más el SDL de test).

## Commit 2 — `test: 001 esquema base (rojo)`

- [ ] `tests/graphql/esquema.test.ts`: `CA-1: POST /graphql devuelve data para una operación nombrada` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-2: una mutación por GET con preflight responde 405 y sin preflight 400, sin ejecutar` (falla).
- [ ] `tests/graphql/http/csrf.test.ts`: `CA-3: un POST text/plain sin preflight se rechaza con HTTP 400 y uno JSON se ejecuta` (falla).
- [ ] `tests/graphql/contexto.test.ts`: `CA-4: yo es null sin sesión y devuelve el usuario con rol del enum con sesión` (falla).
- [ ] `tests/graphql/errores.test.ts`: `CA-5: formatError conserva el extensions.code de cada error de dominio y de Zod` (falla).
- [ ] `tests/graphql/errores.test.ts`: `CA-6: formatError no filtra stack ni SQL de un error no previsto` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-7: un documento inválido devuelve HTTP 400 con BAD_USER_INPUT` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-8: codegen genera los tipos y no hay any en src/graphql` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-9: resetear y sembrar existen en test y no en producción` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-10: salud y subida de imágenes siguen disponibles` (falla).
- [ ] `tests/graphql/esquema.test.ts`: `CA-11: el logger recibe el operationName` (falla).
- [ ] `tests/graphql/http/csrf.test.ts`: `CA-12: con sesión y sin X-CSRF-Token /graphql ejecuta, y con Origin ajeno responde 403` (falla).
- [ ] `tests/graphql/seguridad.test.ts`: `CA-13: exigirRol distingue anónimo, rol insuficiente y rol permitido` (falla).

## Commit 3 — `feat: 001 esquema base (verde)`

- [ ] Agregar `@graphql-tools/schema` a `dependencies` y `codegen` a los scripts.
- [ ] Actualizar `package.json`: `test` incluye `tests/graphql/**`; `test:seguridad` incluye
      `tests/seguridad-graphql/**`; `test:coverage` corre toda la suite.
- [ ] Crear `codegen.ts` (con ambos SDL) y generar `src/graphql/generated/resolvers-types.ts`.
- [ ] Crear `schema.graphql` y `schema.test.graphql`.
- [ ] Crear `contexto.ts` (con `aRolGraphQL`), `errores.ts`, `seguridad.ts`, `servidor.ts` y
      `resolvers/`.
- [ ] Configurar `formatError: crearFormatError(entorno)` en el constructor de `ApolloServer`.
- [ ] Implementar `yo`, `resetear` y el gancho de `sembrar`.
- [ ] Agregar `/graphql` a las rutas exentas del double-submit en `csrf.ts`, conservando
      `mismoOrigen`.
- [ ] Montar `expressMiddleware` en `app.ts` con `crearApp(entorno)`.
- [ ] Conservar `/api/salud`, la subida de imágenes y el resto de REST transitorio.
- [ ] Ejecutar `npm run codegen` y `npm run typecheck`.
- [ ] Poner en verde CA-1 a CA-13.

## Commit 4 — `refactor: 001 esquema base` (opcional)

- [ ] Extraer helpers de error si los resolvers repiten mapeos.
- [ ] Sin cambios de comportamiento.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
