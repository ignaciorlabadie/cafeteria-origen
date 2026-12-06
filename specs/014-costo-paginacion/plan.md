# Plan técnico: 014 — Costo por operación y paginación

## Enfoque

Una regla de costo previa a la ejecución y paginación uniforme en los servicios. El costo usa el
`limit` solicitado para que una lista grande no pase como barata.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | `limit`/`offset` en listas |
| `src/graphql/seguridad.ts` | `calcularCosto`, `MAX_COSTO`, `MAX_LIMIT`, `LIMIT_DEFAULT` |
| `src/graphql/servidor.ts` | Engancha la regla de costo |
| `src/services/*.service.ts` | `limit`/`offset` parametrizados |
| `scripts/check-security.ts` | GQL-04 |
| `tests/seguridad-graphql/costo.test.ts` | CA-1, CA-2, CA-7, CA-8 |
| `tests/graphql/paginacion.test.ts` | CA-3 a CA-6, CA-9 |

## Cambios de esquema o datos

Ninguno en base. Las consultas agregan `LIMIT`/`OFFSET` parametrizados.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/costo.test.ts` | CA-7, CA-8 |
| Integración | `tests/seguridad-graphql/costo.test.ts` | CA-1, CA-2 |
| Integración | `tests/graphql/paginacion.test.ts` | CA-3 a CA-6, CA-9 |
| Estático | `scripts/check-security.ts` | CA-10 |

## Riesgos

- Contar `limit` como constante hace que el ataque con `limit: 50` pase; hay que leer el argumento.
- El default de 20 debe aplicarse también cuando el argumento es `null`.
- El costo no puede depender de la cantidad de filas reales (eso requeriría consultar).
- `offset` grande no debe permitir enumerar toda la tabla sin costo; se documenta como aceptable
  para el TP.

## Orden de commits

1. `spec: 014 costo paginacion`
2. `test: 014 costo paginacion (rojo)`
3. `feat: 014 costo paginacion (verde)`
4. `refactor: 014 costo paginacion` (opcional)
