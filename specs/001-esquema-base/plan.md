# Plan de implementación: 001 · Esquema base de la API GraphQL

**Rama**: `feature/001-esquema-base` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Entrada**: especificación de `specs/001-esquema-base/spec.md`

## Resumen

Montar Apollo Server 4 en `POST /graphql` sobre el Express del TP4, publicar el SDL completo del
enunciado, construir el contexto con el usuario de la sesión, unificar los errores con
`extensions.code` y ocultar todo error inesperado. Solo se implementa `yo`; el resto de las
operaciones responde `NOT_IMPLEMENTED` hasta que llegue su spec. Se agregan `resetear` y `sembrar`
solo en test y un arnés para probar resolvers con cuatro perfiles. Las rutas REST del TP4 no cambian.

## Contexto técnico

**Lenguaje/versión**: TypeScript 5 (`strict`, sin `any`) sobre Node 22.12+, ejecutado con `tsx`.

**Dependencias principales**: Express 4, `@apollo/server` 4.13.0 (`expressMiddleware`),
`graphql` 16.15.0, `@graphql-codegen/cli` + `typescript` + `typescript-resolvers`.

**Almacenamiento**: PostgreSQL en Docker; PGlite en memoria en tests. Sin cambios de esquema.

**Testing**: Vitest 5 (unitarios y resolvers con `server.executeOperation`) y Supertest (HTTP).

**Plataforma**: servidor Node en contenedor Docker (`node:22-alpine`).

**Tipo de proyecto**: servicio web (API + sitio estático en el mismo Express).

**Objetivos de rendimiento**: sin metas nuevas; el arranque de Apollo no debe demorar el healthcheck
de Docker (`start-period` 20 s).

**Restricciones**: no modificar tests del TP4; `/graphql` no exento de CSRF; sin stack trace en
respuestas; sin dependencias nuevas.

**Escala**: 1 endpoint, 8 queries, 7 mutaciones (+2 solo en test).

## Control de constitución

*Se evalúa antes de la Fase 0 y se revisa después del diseño.*

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I · Especificación primero | spec con CA-1…CA-24, SDL, errores, riesgos; se aprueba en PR antes del test rojo | ✅ |
| II · TDD trazable | `tasks.md` asigna un test `CA-n` a cada tarea; commits spec → rojo → verde | ✅ |
| III · Seguridad | CSRF doble (D2), `formatError` con lista blanca (D4), roles en servidor (D5), `resetear` solo en test (D7) | ✅ |
| IV · Dominio intacto | resolvers delgados; `sembrar` reutiliza `inicializarBase()`; ninguna regla de negocio nueva | ✅ |
| V · Tipado estricto | tipos generados desde el SDL (D6); `requiereRol` devuelve usuario no nulo | ✅ |
| VI · Pirámide de tests | unitarios (errores, roles, formatError), resolvers (arnés), integración HTTP (CSRF, GET, salud) | ✅ |
| Restricciones técnicas | Apollo 4 + `expressMiddleware`, estructura `src/graphql/`, REST conservado | ✅ |

Revisión posterior al diseño: sin violaciones. No hace falta la tabla de complejidad.

## Estructura del proyecto

### Documentación (esta funcionalidad)

```text
specs/001-esquema-base/
├── spec.md
├── plan.md               # este archivo
├── research.md           # decisiones D1–D10
├── data-model.md         # contexto, Usuario, errores, perfiles
├── quickstart.md         # validación de punta a punta
├── contracts/
│   ├── schema.graphql
│   └── schema.test.graphql
├── checklists/requirements.md
└── tasks.md              # lo genera /speckit-tasks
```

### Código fuente

```text
codegen.ts                         # NUEVO: configuración de GraphQL Code Generator
src/
├── app.ts                         # CAMBIA: monta /graphql después de verificarCsrf
├── graphql/
│   ├── schema.graphql             # NUEVO: contrato (idéntico a contracts/schema.graphql)
│   ├── schema.test.graphql        # NUEVO: resetear y sembrar (solo NODE_ENV=test)
│   ├── generated/tipos.ts         # NUEVO (generado): tipos de resolvers
│   ├── contexto.ts                # NUEVO: Contexto, crearContexto(req), Loaders
│   ├── errores.ts                 # NUEVO: constructores por código y requiereRol
│   ├── seguridad.ts               # NUEVO: formatError y lista blanca de códigos
│   ├── servidor.ts                # NUEVO: crearServidorGraphQL() e iniciarGraphQL()
│   └── resolvers/
│       ├── index.ts               # NUEVO: une los resolvers por tipo
│       ├── Query.ts               # NUEVO: yo
│       ├── Usuario.ts             # NUEVO: id, usuario, rol (mapeo de roles)
│       ├── pendientes.ts          # NUEVO: operaciones sin spec → NOT_IMPLEMENTED
│       └── Test.ts                # NUEVO: resetear y sembrar
└── middleware/                    # sin cambios
tests/
└── graphql/
    ├── arnes.ts                   # NUEVO: ejecutar(op, vars, perfil)
    ├── errores.test.ts            # unitarios: CA-8, CA-9, CA-10
    ├── seguridad.test.ts          # unitarios: CA-11, CA-12, CA-13
    ├── esquema.test.ts            # resolvers: CA-2, CA-4, CA-14, CA-19, CA-20, CA-21, CA-22
    └── http.test.ts               # integración: CA-1, CA-3, CA-6, CA-7, CA-15–CA-18, CA-23
```

`package.json`: script `codegen` y `tests/graphql/*.test.ts` dentro de `npm test`. CA-5 se verifica
en CI (`npm run codegen && git diff --exit-code`). CA-24 lo verifican las baterías existentes.

**Decisión de estructura**: proyecto único; todo lo nuevo de GraphQL vive en `src/graphql/` como
pide el enunciado, y los tests en `tests/graphql/`.

## Diseño por componente

1. **`servidor.ts`**: `crearServidorGraphQL()` arma `typeDefs` (schema + extensión de test si
   `NODE_ENV=test`) y `resolvers`, y crea `ApolloServer<Contexto>` con `csrfPrevention: true`,
   `includeStacktraceInErrorResponses: false` y `formatError`. `iniciarGraphQL()` hace `start()` una
   sola vez y devuelve `expressMiddleware(server, { context: ({ req }) => crearContexto(req) })`.
2. **`app.ts`**: después de las rutas existentes y antes de `rutaNoEncontrada`, monta
   `app.use('/graphql', middlewareDiferido)`, que espera la promesa de `iniciarGraphQL()` (D1).
   `/graphql` queda detrás de `express.json` y `verificarCsrf` (D2).
3. **`contexto.ts`**: `crearContexto(req)` → `{ usuario: obtenerSesion(req)?.usuario ?? null, loaders: {} }`.
4. **`errores.ts` / `seguridad.ts`**: ver D4 y D5 en `research.md`.
5. **Resolvers**: `Query.yo` devuelve `contexto.usuario`; `Usuario` mapea campos (data-model);
   `pendientes.ts` cubre las demás operaciones; `Test.ts` implementa `resetear` y `sembrar`.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Arranque de Apollo después de la primera petición | middleware diferido que espera la promesa de `start()` |
| Romper los tests del TP4 | `app` sigue sincrónico; no se tocan tests existentes; CA-24 |
| Archivo generado desactualizado | se versiona y CI corre `codegen` + `git diff --exit-code` |
| Stack trace o SQL en respuestas | `includeStacktraceInErrorResponses: false` + lista blanca (CA-12) |
| `resetear` disponible fuera de test | extensión del esquema condicionada a `NODE_ENV=test` (CA-21) |
| Tests HTTP de CSRF flakey por estado global de sesiones | cada test crea su propio usuario y agente de Supertest |

## Seguimiento de complejidad

Sin violaciones de la constitución que justificar.
