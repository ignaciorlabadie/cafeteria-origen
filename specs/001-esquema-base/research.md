# Investigación (Fase 0): 001 · Esquema base

Cada decisión resuelve una incógnita del contexto técnico. Verificado contra el código de
`@apollo/server@4.13.0` instalado en `node_modules`.

## D1 · Cómo montar Apollo sin volver asíncrona la exportación de `app`

- **Decisión**: `src/app.ts` sigue exportando `app` de forma sincrónica. `src/graphql/servidor.ts`
  crea el `ApolloServer` y expone `iniciarGraphQL()`, que hace `await server.start()` y devuelve el
  middleware de `expressMiddleware`. En `app.ts` se monta en `/graphql` un middleware que espera esa
  promesa (iniciada una sola vez) y delega en ella; si el arranque falla, pasa el error a `next`.
- **Razón**: los tests del TP4 (`tests/helpers.ts`) y `src/server.ts` importan `app` directamente.
  Volverlo asíncrono obligaría a modificar tests existentes, lo que la constitución desaconseja
  (principio II) y la spec prohíbe (CA-24).
- **Alternativas descartadas**: exportar `crearApp(): Promise<Express>` (rompe imports de los tests
  del TP4); arrancar Apollo en `server.ts` antes de `listen` (los tests con Supertest no pasarían por
  ese código).

## D2 · Orden de middlewares y CSRF

- **Decisión**: `/graphql` se monta **después** de `express.json` y de `verificarCsrf`, igual que las
  rutas REST, y **no** se agrega a `RUTAS_EXENTAS`. Apollo con `csrfPrevention: true` (valor por
  defecto, se explicita en el código).
- **Razón**: defensa en profundidad para la falla 8: `csrfPrevention` bloquea peticiones «simples»
  (formularios, `text/plain`) y `verificarCsrf` exige el token double-submit cuando hay sesión y
  controla `Origin`. Así un `POST` con sesión sin token responde 403 antes de llegar a Apollo (CA-16).
- **Consecuencia**: el front (spec 019) debe enviar `X-CSRF-Token` cuando hay sesión. Los tests de
  integración obtienen el token con `GET /api/csrf-token`, como los del TP4.

## D3 · Mutaciones por GET

- **Decisión**: no hace falta código propio. Apollo 4 responde HTTP 405 con `Allow: POST` cuando una
  mutación llega por GET (`requestPipeline.js`). Además, `csrfPrevention` rechaza con 400 un GET sin
  cabecera propia. El test de CA-3 verifica que la mutación no se ejecutó y que el estado es 4xx.

## D4 · Ocultar detalles internos en los errores

- **Decisión**: `includeStacktraceInErrorResponses: false` siempre (no depende de `NODE_ENV`) y
  `formatError(formateado, error)` en `src/graphql/seguridad.ts`:
  - obtiene el error original con `unwrapResolverError(error)`;
  - si `extensions.code` está en la lista blanca de códigos esperados (`BAD_USER_INPUT`,
    `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`, `NOT_IMPLEMENTED`) o es un error
    de validación/parseo de GraphQL (`GRAPHQL_VALIDATION_FAILED`, `GRAPHQL_PARSE_FAILED`,
    `BAD_REQUEST`), devuelve solo `message`, `locations`, `path` y `extensions.code`;
  - en cualquier otro caso registra el error completo con `console.error` y devuelve
    `{ message: 'Error interno del servidor.', extensions: { code: 'INTERNAL_SERVER_ERROR' } }`
    conservando `path` y `locations`.
- **Razón**: por defecto Apollo incluye `stacktrace` fuera de producción, y un error de `pg` lleva SQL
  en el mensaje (fallas 21–22). Una lista blanca es más segura que una lista negra.
- **Nota**: los errores de validación de GraphQL pueden contener sugerencias «Did you mean…?»; se
  eliminan en la spec 017 (falla 31), no acá.

## D5 · Errores esperados y control de roles

- **Decisión**: `src/graphql/errores.ts` exporta una función por código (`entradaInvalida`,
  `noEncontrado`, `noAutenticado`, `prohibido`, `demasiadosIntentos`, `noImplementado`) que crean
  `GraphQLError` con `extensions.code`, y `requiereRol(contexto, ...roles)` que devuelve el usuario
  (con tipo no nulo) o lanza `UNAUTHENTICATED` / `FORBIDDEN`. Los mensajes por defecto replican los
  del middleware REST (`src/middleware/auth.ts`).
- **Razón**: un solo lugar para los códigos evita errores de tipeo y unifica los mensajes.

## D6 · Tipos generados y mapeo de entidades internas

- **Decisión**: `codegen.ts` con `@graphql-codegen/typescript` + `typescript-resolvers`, que lee
  `src/graphql/schema.graphql` y `src/graphql/schema.test.graphql` y genera
  `src/graphql/generated/tipos.ts`. Configuración:
  - `contextType: '../contexto#Contexto'`;
  - `mappers: { Usuario: '../../tipos#UsuarioSesion' }`: el resolver de `yo` devuelve el objeto de
    la sesión y `Usuario` resuelve sus campos;
  - `useTypeImports: true`, `strictScalars: true` y `scalars: { ID: 'string' }`.
- **Rol**: la base guarda `admin|barista|mozo|cliente` y el contrato expone `ADMIN|…`. Se resuelve en
  `Usuario.rol` con un `Record<RolInterno, Rol>` tipado (sin conversiones de cadenas sueltas).
- **Archivo generado**: se versiona en git para que `npm run typecheck` funcione sin generar antes,
  y CI verifica que `npm run codegen` no deje diferencias (SC del roadmap).

## D7 · Mutaciones solo para test

- **Decisión**: `schema.test.graphql` con `extend type Mutation { resetear: Boolean! sembrar: Boolean! }`.
  `servidor.ts` arma `typeDefs` y `resolvers` incluyendo esa extensión **solo** si
  `process.env.NODE_ENV === 'test'`.
  - `resetear`: `DELETE FROM pedido_items`, `DELETE FROM pedidos`, `DELETE FROM comentarios` con
    `db.query` (sin parámetros de usuario).
  - `sembrar`: llama a `inicializarBase()`, que ya es idempotente (`ON CONFLICT DO NOTHING`).
- **Razón**: si la extensión no está en el esquema, la operación ni siquiera valida (CA-21); no basta
  con un `if` dentro del resolver.

## D8 · Operaciones todavía no implementadas

- **Decisión**: `src/graphql/resolvers/pendientes.ts` asigna a cada campo de `Query` y `Mutation`
  sin spec un resolver que lanza `noImplementado()`. Cada spec siguiente reemplaza su entrada por el
  resolver real.
- **Razón**: sin resolver, Apollo devolvería `null` en campos no nulos y el error terminaría como
  `INTERNAL_SERVER_ERROR`, indistinguible de un bug (CA-14).

## D9 · Arnés de tests

- **Decisión**: `tests/graphql/arnes.ts` crea el servidor con `crearServidorGraphQL()` y exporta
  `ejecutar(operacion, variables, perfil)`, donde `perfil` es `'anonimo' | 'cliente' | 'barista' |
  'admin'`. Usa `server.executeOperation({ query, variables }, { contextValue })` y devuelve la
  respuesta de un solo resultado (`body.kind === 'single'`) tipada.
- **Ubicación de tests**: `tests/graphql/*.test.ts` para resolvers y unitarios, e
  `tests/graphql/http.test.ts` para integración con Supertest. Se agregan al script `npm test`.

## D10 · Formato de fechas y contexto técnico pendiente

- Sin incógnitas abiertas: no quedan `NEEDS CLARIFICATION`.
