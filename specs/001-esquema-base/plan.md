# Plan de implementación: 001 · Esquema base de la API GraphQL

**Rama**: `feature/001-esquema-base` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Montar Apollo Server 4 en `POST /graphql` sobre el Express del TP4, publicar el SDL completo del
enunciado, construir el contexto con el usuario de la sesión, unificar los errores con
`extensions.code` y ocultar todo error inesperado. Solo se implementa `yo`; el resto de las
operaciones responde `NOT_IMPLEMENTED` hasta que llegue su spec. Se agregan `resetear` y `sembrar`
solo en test y un arnés para probar resolvers con cuatro perfiles. Las rutas REST del TP4 no cambian.

## Contexto técnico

- **Lenguaje**: TypeScript 5 (`strict`, sin `any`) sobre Node 22.12+, ejecutado con `tsx`.
- **Dependencias**: Express 4, `@apollo/server` 4.13.0 (`expressMiddleware`), `graphql` 16.15.0,
  `@graphql-codegen/cli` + `typescript` + `typescript-resolvers`. Sin dependencias nuevas.
- **Almacenamiento**: PostgreSQL en Docker; PGlite en memoria en tests. Sin cambios de tablas.
- **Testing**: Vitest 5 (unitarios y resolvers con `server.executeOperation`) y Supertest (HTTP).
- **Restricciones**: no modificar tests del TP4; `/graphql` no exento de CSRF; sin stack trace en
  respuestas.

## Control de constitución

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I · Especificación primero | spec con CA-1…CA-24, SDL, errores y riesgos; se aprueba en PR antes del test rojo | ✅ |
| II · TDD trazable | `tasks.md` asigna un test `CA-n` a cada tarea; commits spec → rojo → verde | ✅ |
| III · Seguridad | CSRF doble (D2), `formatError` con lista blanca (D4), roles en servidor (D5), `resetear` solo en test (D7) | ✅ |
| IV · Dominio intacto | resolvers delgados; `sembrar` reutiliza `inicializarBase()`; sin reglas de negocio nuevas | ✅ |
| V · Tipado estricto | tipos generados desde el SDL (D6); `requiereRol` devuelve usuario no nulo | ✅ |
| VI · Pirámide de tests | unitarios (errores, roles, `formatError`), resolvers (arnés), integración HTTP | ✅ |

Sin violaciones que justificar.

## Estructura

```text
codegen.ts                         # NUEVO: configuración de GraphQL Code Generator
src/
├── app.ts                         # CAMBIA: monta /graphql después de verificarCsrf
└── graphql/
    ├── schema.graphql             # NUEVO: contrato (SDL de spec.md, única fuente de verdad)
    ├── schema.test.graphql        # NUEVO: resetear y sembrar (solo NODE_ENV=test)
    ├── generated/tipos.ts         # NUEVO (generado y versionado)
    ├── contexto.ts                # NUEVO: Contexto y crearContexto(req)
    ├── errores.ts                 # NUEVO: constructores por código y requiereRol
    ├── seguridad.ts               # NUEVO: formatError y lista blanca de códigos
    ├── servidor.ts                # NUEVO: crearServidorGraphQL() e iniciarGraphQL()
    └── resolvers/
        ├── index.ts               # une los resolvers por tipo
        ├── Query.ts               # yo
        ├── Usuario.ts             # id, usuario, rol
        ├── pendientes.ts          # operaciones sin spec → NOT_IMPLEMENTED
        └── Test.ts                # resetear y sembrar
tests/graphql/
├── arnes.ts                       # ejecutar(operacion, variables, perfil)
├── errores.test.ts                # unitarios: CA-8, CA-9, CA-10
├── seguridad.test.ts              # unitarios: CA-11, CA-12, CA-13
├── esquema.test.ts                # resolvers: CA-2, CA-4, CA-14, CA-19 a CA-22
└── http.test.ts                   # integración: CA-1, CA-3, CA-6, CA-7, CA-15 a CA-18, CA-23
```

CA-5 se verifica en CI (`npm run codegen && git diff --exit-code`). CA-24 lo verifican las baterías
existentes.

## Decisiones

Verificadas contra el código de `@apollo/server@4.13.0` instalado.

**D1 · Montaje sin volver asíncrona la exportación de `app`.** `src/app.ts` sigue exportando `app`
de forma sincrónica. `servidor.ts` expone `iniciarGraphQL()`, que hace `await server.start()` una sola
vez y devuelve el middleware de `expressMiddleware`. En `app.ts` se monta en `/graphql` un middleware
que espera esa promesa y delega en ella (si el arranque falla, pasa el error a `next`). *Por qué*:
`tests/helpers.ts` y `src/server.ts` importan `app` directamente; volverlo asíncrono obligaría a
modificar tests del TP4 (CA-24).

**D2 · Orden de middlewares y CSRF.** `/graphql` se monta después de `express.json` y de
`verificarCsrf`, igual que las rutas REST, y no se agrega a `RUTAS_EXENTAS`. Apollo con
`csrfPrevention: true` explícito. *Por qué*: defensa en profundidad para la falla 8. `csrfPrevention`
bloquea peticiones «simples» y `verificarCsrf` exige el token cuando hay sesión y controla `Origin`.
*Consecuencia*: el front (spec 019) envía `X-CSRF-Token` cuando hay sesión; los tests lo obtienen con
`GET /api/csrf-token`, como los del TP4.

**D3 · Mutaciones por GET.** Sin código propio: Apollo 4 responde 405 con `Allow: POST`, y
`csrfPrevention` rechaza con 400 un GET sin cabecera propia.

**D4 · Ocultar detalles internos.** `includeStacktraceInErrorResponses: false` siempre y
`formatError(formateado, error)` en `seguridad.ts`:
- obtiene el error original con `unwrapResolverError(error)`;
- si el código está en la lista blanca (`BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`,
  `FORBIDDEN`, `TOO_MANY_REQUESTS`, `NOT_IMPLEMENTED`, `GRAPHQL_VALIDATION_FAILED`,
  `GRAPHQL_PARSE_FAILED`, `BAD_REQUEST`), devuelve solo `message`, `locations`, `path` y
  `extensions.code`;
- si no, registra el error completo con `console.error` y devuelve «Error interno del servidor.» con
  `INTERNAL_SERVER_ERROR`.

*Por qué*: Apollo incluye `stacktrace` fuera de producción y un error de `pg` lleva SQL en el mensaje
(fallas 21–22); una lista blanca es más segura que una negra. Las sugerencias «Did you mean…?» se
eliminan en la spec 017.

**D5 · Errores esperados y roles.** `errores.ts` exporta un constructor por código y
`requiereRol(contexto, ...roles)`, que devuelve el usuario (tipo no nulo) o lanza `UNAUTHENTICATED` /
`FORBIDDEN`. Los mensajes replican los de `src/middleware/auth.ts`.

**D6 · Tipos generados.** `codegen.ts` lee `schema.graphql` y `schema.test.graphql` y genera
`src/graphql/generated/tipos.ts` con `contextType: '../contexto#Contexto'`,
`mappers: { Usuario: '../../tipos#UsuarioSesion' }`, `useTypeImports`, `strictScalars` y
`ID: string`. El archivo generado se versiona para que `typecheck` funcione sin generar antes.

**D7 · Mutaciones solo para test.** `schema.test.graphql` contiene
`extend type Mutation { resetear: Boolean! sembrar: Boolean! }` y `servidor.ts` la incluye (con sus
resolvers) **solo** si `NODE_ENV === 'test'`. `resetear` borra `pedido_items`, `pedidos` y
`comentarios`; `sembrar` llama a `inicializarBase()`, que ya es idempotente. *Por qué*: si no está en
el esquema, la operación ni siquiera valida (CA-21).

**D8 · Operaciones pendientes.** `pendientes.ts` asigna a cada campo de `Query` y `Mutation` sin spec
un resolver que lanza `noImplementado()`. Cada spec siguiente reemplaza su entrada. *Por qué*: sin
resolver, un campo no nulo terminaría como `INTERNAL_SERVER_ERROR`, indistinguible de un bug.

**D9 · Arnés de tests.** `tests/graphql/arnes.ts` crea el servidor con `crearServidorGraphQL()` y
exporta `ejecutar(operacion, variables, perfil)` con `server.executeOperation` y el perfil como
`contextValue`; devuelve el resultado único (`body.kind === 'single'`) tipado.

## Modelo

**Contexto** (se crea una vez por petición; nunca se comparte entre peticiones):

| Campo | Tipo | Origen |
|---|---|---|
| `usuario` | `UsuarioSesion \| null` | `obtenerSesion(req)?.usuario ?? null` |
| `loaders` | `Loaders` (vacío por ahora) | lo completa la spec 010 |

**`UsuarioSesion` → `Usuario`**:

| GraphQL | Interno (`src/tipos.ts`) | Transformación |
|---|---|---|
| `id: ID!` | `id: number` | `String(id)` |
| `usuario: String!` | `username` | igual |
| `rol: Rol!` | `'admin' \| 'barista' \| 'mozo' \| 'cliente'` | `Record<RolInterno, Rol>`: `admin→ADMIN`, etc. |

**Errores esperados** (mensajes fijos; nunca concatenan entrada del usuario):

| Código | Constructor | Mensaje por defecto |
|---|---|---|
| `BAD_USER_INPUT` | `entradaInvalida(mensaje)` | lo indica quien lo lanza |
| `NOT_FOUND` | `noEncontrado(mensaje)` | lo indica quien lo lanza |
| `UNAUTHENTICATED` | `noAutenticado()` | «Necesitás iniciar sesión.» |
| `FORBIDDEN` | `prohibido()` | «No tenés permisos para esta operación.» |
| `TOO_MANY_REQUESTS` | `demasiadosIntentos()` | «Demasiados intentos. Probá de nuevo en unos minutos.» |
| `NOT_IMPLEMENTED` | `noImplementado()` | «Esta operación todavía no está disponible.» |

**Perfiles del arnés**:

| Perfil | `usuario` |
|---|---|
| `anonimo` | `null` |
| `cliente` | `{ id: 101, username: 'cliente_prueba', rol: 'cliente', nombre: 'Cliente' }` |
| `barista` | `{ id: 102, username: 'barista_prueba', rol: 'barista', nombre: 'Barista' }` |
| `admin` | `{ id: 103, username: 'admin_prueba', rol: 'admin', nombre: 'Admin' }` |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Petición antes de que Apollo termine de arrancar | middleware que espera la promesa de `start()` (D1) |
| Romper los tests del TP4 | `app` sigue sincrónico; no se tocan tests existentes (CA-24) |
| Tipos generados desactualizados | se versionan y CI corre `codegen` + `git diff --exit-code` (CA-5) |
| Stack trace o SQL en respuestas | `includeStacktraceInErrorResponses: false` + lista blanca (CA-12) |
| `resetear` disponible fuera de test | extensión condicionada a `NODE_ENV=test` (CA-21) |
| Tests HTTP afectados por sesiones de otros tests | cada test crea su propio usuario y agente de Supertest |

## Verificación

Automática (sin Docker):

```bash
npm run codegen && git diff --exit-code src/graphql/generated
npm run typecheck
npm test                 # incluye tests/graphql: CA-1 a CA-24
npm run test:seguridad   # 29/29
npm run check:security   # 37/37
```

Manual, con `docker compose up -d --build`:

| Paso | Petición | Esperado | CA |
|---|---|---|---|
| Consulta anónima | `POST /graphql` JSON con `query Yo { yo { id usuario rol } }` | `{"data":{"yo":null}}` | CA-1 |
| Mutación por GET | `GET /graphql?query=mutation%20L%7Blogout%7D` con `apollo-require-preflight: true` | 405 | CA-3 |
| Contenido simple | `POST /graphql` con `Content-Type: text/plain` | 400 | CA-15 |
| Operación pendiente | `POST` con `query P { productos { id } }` | `NOT_IMPLEMENTED`, sin `stacktrace` | CA-14 |
| `resetear` fuera de test | `POST` con `mutation R { resetear }` | error de validación | CA-21 |
| Con sesión | login como barista en `admin.html` y `fetch('/graphql')` con `X-CSRF-Token` | `rol: BARISTA`; sin token → 403 | CA-6, CA-16 |
| Salud | `GET /api/salud` | `{"ok":true,...}` | CA-23 |
