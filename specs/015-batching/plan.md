# Plan técnico: 015 — Batching deshabilitado

## Enfoque

Un middleware de Express que rechaza los bodies en arreglo antes de Apollo, más
`allowBatchedHttpRequests: false` como segunda barrera. El límite de body de 018 actúa como tercera
barrera.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/app.ts` | Middleware que rechaza `Array.isArray(req.body)` antes de Apollo |
| `src/graphql/servidor.ts` | `allowBatchedHttpRequests: false` (segunda barrera) |
| `src/graphql/errores.ts` | Formato del error de lote |
| `scripts/check-security.ts` | GQL-05 |
| `tests/seguridad-graphql/batching.test.ts` | CA-1 a CA-4 |
| `tests/e2e/batching.spec.ts` | CA-6 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Integración | `tests/seguridad-graphql/batching.test.ts` | CA-1, CA-2, CA-3 |
| Unitario | `tests/seguridad-graphql/batching.test.ts` | CA-4 |
| Estático | `scripts/check-security.ts` | CA-5 |
| E2E | `tests/e2e/batching.spec.ts` | CA-6 |

## Riesgos

- `allowBatchedHttpRequests: false` devuelve un 400 de petición sin arreglo `errors`; por eso el
  middleware es la fuente del `BAD_USER_INPUT` que exige la spec.
- Un test que envía un arreglo con `Content-Type` correcto debe recibir el error de batching, no el
  de CSRF.
- El middleware debe montarse después de `express.json()` para ver `req.body` ya parseado.

## Orden de commits

1. `spec: 015 batching`
2. `test: 015 batching (rojo)`
3. `feat: 015 batching (verde)`
4. `refactor: 015 batching` (opcional)
