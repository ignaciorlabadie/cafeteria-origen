# Plan técnico: 001 — Esquema base y endpoint GraphQL

## Enfoque

Montar Apollo Server 4 sobre el Express existente sin mover lógica de negocio. El SDL se carga
desde archivo, los resolvers son delgados y el contexto reutiliza la sesión del TP4. El formato de
errores se centraliza para que ninguna spec posterior invente códigos.

## Archivos

| Archivo | Cambio |
|---|---|
| `package.json` | Agregar `@graphql-tools/schema`, script `codegen` y actualizar `test`, `test:seguridad` y `test:coverage` |
| `codegen.ts` | Configuración de GraphQL Code Generator |
| `src/graphql/schema.graphql` | `Rol`, `Usuario`, `Query.yo` |
| `src/graphql/schema.test.graphql` | `Mutation.resetear`, `Mutation.sembrar` |
| `src/graphql/contexto.ts` | Usuario de sesión, `req`, `res`, loaders por request |
| `src/graphql/errores.ts` | Clases de dominio, `aGraphQLError`, `formatearError` y plugin `formateoDeErrores(entorno)` |
| `src/graphql/servidor.ts` | `crearServidorGraphQL`, ensamblado condicional del SDL |
| `src/graphql/resolvers/index.ts` | Composición de resolvers |
| `src/graphql/resolvers/query.ts` | `yo` |
| `src/graphql/resolvers/test.ts` | `resetear`, gancho de `sembrar` |
| `src/graphql/generated/resolvers-types.ts` | Generado; no se edita a mano |
| `src/app.ts` | `crearApp(entorno)`, montaje de `/graphql`, salud e imágenes |
| `playwright.config.ts` | `webServer`, `NODE_ENV=test`, `DB_DRIVER=pglite` y `SEED_*_PASSWORD` |
| `tests/e2e/helpers.ts` | `reiniciarBase()` y utilidades de los E2E |
| `tests/graphql/esquema.test.ts` | Integración de CA-1 a CA-11 |
| `tests/graphql/errores.test.ts` | Unitarios de `formatearError` y `aGraphQLError` |
| `tests/graphql/contexto.test.ts` | Unitarios de contexto |
| `tests/e2e/csrf.spec.ts` | CA-12 (CSRF de punta a punta) |

## Cambios de esquema o datos

No hay migración de base en esta spec. `resetear` reutiliza `inicializarBase()` y limpia las
tablas existentes. `sembrar` queda como gancho para 004; en 001 solo se prueba que existe y
responde un booleano.

`playwright.config.ts` se crea en esta spec porque el E2E de CSRF lo necesita. El `webServer` fija
`NODE_ENV=test`, `DB_DRIVER=pglite` y las `SEED_*_PASSWORD` de los usuarios de prueba.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/graphql/errores.test.ts` | CA-5, CA-6, CA-7 (mapeo y ocultamiento) |
| Unitario | `tests/graphql/contexto.test.ts` | CA-4 (anónimo y con sesión) |
| Integración | `tests/graphql/esquema.test.ts` | CA-1, CA-2, CA-3, CA-8, CA-9, CA-10, CA-11 |
| Seguridad | Se completa en 011–018 | — |
| E2E | `tests/e2e/csrf.spec.ts` | CA-12 (CSRF de punta a punta) |

`npm test` debe incluir `tests/graphql/**` además de los tests funcionales que sigan vigentes.
`npm run test:seguridad` debe incluir `tests/seguridad-graphql/**`, y `test:coverage` corre toda la
suite. Sin este cambio, los “verdes” no ejecutan las specs nuevas.

El E2E de CSRF usa `tests/e2e/helpers.ts`, pero no `Mutation.sembrar`: el rechazo por CSRF ocurre
antes de tocar la base.

## Riesgos

- `@graphql-tools/schema` tiene que quedar como dependencia explícita, no transitiva.
- El orden de middleware importa: `express.json` debe parsear antes de Apollo; el límite de 100 KB
  se ajusta en 018.
- Si el SDL de test se ensambla por error en producción, `resetear` quedaría expuesto.
- El plugin de formateo no debe reenviar `extensions.exception` de Apollo. En Apollo 4 no existe
  `formatError` como opción: si el agente la busca, el typecheck falla. El punto de extensión es
  `requestDidStart` → `willSendResponse`.
- El rechazo de CSRF es HTTP 400 con texto plano; no pasa por el plugin. El test debe afirmar el
  status y el mensaje, no un `extensions.code` inventado.
- `playwright.config.ts` se crea en 001, no en 019: si se difiere, el E2E de CA-12 no puede correr y
  la spec no queda realmente en verde. El `webServer` debe fijar `DB_DRIVER=pglite` para no depender
  de Docker.

## Orden de commits

1. `spec: 001 esquema base`
2. `test: 001 esquema base (rojo)`
3. `feat: 001 esquema base (verde)`
4. `refactor: 001 esquema base` (solo si hace falta)
