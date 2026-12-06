# Plan técnico: 013 — Límite de profundidad

## Enfoque

Una regla de validación estándar de GraphQL (`graphql-depth-limit`) con máximo 6, ignorando la
introspección solo fuera de producción.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/seguridad.ts` | `MAX_DEPTH`, `reglaDeProfundidad(entorno)` |
| `src/graphql/servidor.ts` | `validationRules` |
| `src/graphql/seguridad.ts` | `formatError` conserva el `TOO_MANY_REQUESTS` de la regla |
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

- `graphql-depth-limit` cuenta los campos de introspección; hay que ignorar `__schema` y `__type`
  (no la regex `/_/`) solo en dev/test.
- El error de la regla llega como error de validación sin código: `reglaDeProfundidad` lo reemplaza
  por uno con `TOO_MANY_REQUESTS`, y `formatError` no debe convertirlo en `BAD_USER_INPUT`.
- La consulta del CA-3 tiene que ser válida en todo lo demás (`pedido(id:)`, subselecciones), o el
  test pasaría por el error equivocado.
- Un test con profundidad 6 debe usar el esquema real, no uno de prueba.

## Orden de commits

1. `spec: 013 profundidad`
2. `test: 013 profundidad (rojo)`
3. `feat: 013 profundidad (verde)`
4. `refactor: 013 profundidad` (opcional)
