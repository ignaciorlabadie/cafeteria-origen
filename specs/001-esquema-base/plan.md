# Plan técnico: 001 — Esquema base y endpoint GraphQL

## Enfoque

Montar Apollo Server 4 sobre el Express existente sin mover lógica de negocio. El SDL se carga
desde archivo, los resolvers son delgados y el contexto reutiliza la sesión del TP4. El formato de
errores se centraliza en `formatError` (opción de Apollo Server 4) para que ninguna spec posterior
invente códigos, y los helpers de autorización quedan disponibles desde el principio.

## Archivos

| Archivo | Cambio |
|---|---|
| `package.json` | Agregar `@graphql-tools/schema`, script `codegen` y actualizar `test`, `test:seguridad` y `test:coverage` |
| `codegen.ts` | Configuración de GraphQL Code Generator (SDL de producción + SDL de test) |
| `src/graphql/schema.graphql` | `Rol`, `Usuario`, `Query.yo` |
| `src/graphql/schema.test.graphql` | `Mutation.resetear`, `Mutation.sembrar` |
| `src/graphql/contexto.ts` | Usuario de sesión con rol mapeado al enum, `req`, `res`, loaders por request |
| `src/graphql/errores.ts` | Clases de dominio y `aGraphQLError` |
| `src/graphql/seguridad.ts` | `crearFormatError(entorno)`, `exigirSesion`, `exigirRol` |
| `src/graphql/servidor.ts` | `crearServidorGraphQL`, ensamblado condicional del SDL, plugin de log de `operationName` |
| `src/graphql/resolvers/index.ts` | Composición de resolvers tipada con `Resolvers` |
| `src/graphql/resolvers/query.ts` | `yo` |
| `src/graphql/resolvers/test.ts` | `resetear`, gancho de `sembrar` |
| `src/graphql/generated/resolvers-types.ts` | Generado; no se edita a mano |
| `src/middleware/csrf.ts` | `/graphql` exento del double-submit, no del chequeo de `Origin` |
| `src/app.ts` | `crearApp(entorno)`, montaje de `/graphql`, salud e imágenes |
| `tests/graphql/esquema.test.ts` | Integración de CA-1, CA-2, CA-7, CA-8, CA-9, CA-10, CA-11 |
| `tests/graphql/http/csrf.test.ts` | Integración HTTP de CA-3 y CA-12 |
| `tests/graphql/errores.test.ts` | Unitarios de `formatError` y `aGraphQLError` |
| `tests/graphql/seguridad.test.ts` | Unitarios de `exigirSesion` y `exigirRol` |
| `tests/graphql/contexto.test.ts` | Unitarios de contexto y mapeo de rol |

## Cambios de esquema o datos

No hay migración de base en esta spec. `resetear` reutiliza `inicializarBase()` y limpia las
tablas existentes. `sembrar` queda como gancho para 004; en 001 solo se prueba que existe y
responde un booleano.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/graphql/errores.test.ts` | CA-5, CA-6 (mapeo y ocultamiento en `formatError`) |
| Unitario | `tests/graphql/seguridad.test.ts` | CA-13 (helpers de rol) |
| Unitario | `tests/graphql/contexto.test.ts` | CA-4 (anónimo, con sesión y mapeo de rol) |
| Integración | `tests/graphql/esquema.test.ts` | CA-1, CA-2, CA-7, CA-8, CA-9, CA-10, CA-11 |
| Integración HTTP | `tests/graphql/http/csrf.test.ts` | CA-3, CA-12 (Supertest contra `POST /graphql`) |
| Seguridad | Se completa en 011–019 | — |

`npm test` debe incluir `tests/graphql/**` además de los tests funcionales que sigan vigentes.
`npm run test:seguridad` debe incluir `tests/seguridad-graphql/**`, y `test:coverage` corre toda la
suite. Sin este cambio, los “verdes” no ejecutan las specs nuevas.

## Riesgos

- `@graphql-tools/schema` tiene que quedar como dependencia explícita, no transitiva.
- El orden de middleware importa: `express.json` debe parsear antes de Apollo; el límite de 100 KB
  se ajusta en 018.
- Si el SDL de test se ensambla por error en producción, `resetear` quedaría expuesto.
- `formatError` no debe reenviar `extensions.stacktrace` ni `exception`. En Apollo 4 su firma es
  `(formattedError, error)`: el segundo argumento es el error original y se usa para clasificar.
- El rechazo de CSRF de Apollo es HTTP 400 con texto plano; no pasa por `formatError`. El test debe
  afirmar el status y que no hubo ejecución, no un `extensions.code` inventado.
- Un `GET` de mutación sin header de preflight se corta por CSRF (400) antes del 405: el test de
  CA-2 cubre ambos casos.
- Exceptuar `/graphql` de `verificarCsrf` sin conservar `mismoOrigen` reabriría la falla 8.

## Orden de commits

1. `spec: 001 esquema base`
2. `test: 001 esquema base (rojo)`
3. `feat: 001 esquema base (verde)`
4. `refactor: 001 esquema base` (solo si hace falta)
