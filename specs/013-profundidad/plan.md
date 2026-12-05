# Plan técnico: 013 — Límite de profundidad

## Enfoque

Una regla de validación estándar de GraphQL (`graphql-depth-limit`) con máximo 6, ignorando la
introspección solo fuera de producción.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/seguridad.ts` | `MAX_DEPTH`, `reglaDeProfundidad(entorno)` |
| `src/graphql/servidor.ts` | `validationRules` |
| `src/graphql/errores.ts` | Mapeo del error de profundidad |
| `scripts/check-security.ts` | GQL-03 |
| `tests/seguridad-graphql/profundidad.test.ts` | CA-1 a CA-6 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Integración | `tests/seguridad-graphql/profundidad.test.ts` | CA-1 a CA-5 |
| Integración | `tests/seguridad-graphql/profundidad.test.ts` | CA-6 |
| Estático | `scripts/check-security.ts` | CA-7 |

## Riesgos

- `graphql-depth-limit` cuenta los campos de introspección; hay que ignorarlos en dev/test.
- El error de la regla llega como error de validación; el plugin de formateo debe traducirlo a
  `TOO_MANY_REQUESTS`, no a `BAD_USER_INPUT`.
- Un test con profundidad 6 debe usar el esquema real, no uno de prueba.

## Orden de commits

1. `spec: 013 profundidad`
2. `test: 013 profundidad (rojo)`
3. `feat: 013 profundidad (verde)`
4. `refactor: 013 profundidad` (opcional)
