# Plan técnico: 011 — Introspección cerrada en producción

## Enfoque

Una sola opción de Apollo atada al entorno y la ausencia de landings. La fábrica `crearApp(entorno)`
permite probar producción sin cambiar variables globales.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/servidor.ts` | `introspection` según entorno; sin landings |
| `src/app.ts` | `crearApp(entorno)` |
| `scripts/check-security.ts` | Control GQL-01 |
| `tests/seguridad-graphql/introspeccion.test.ts` | CA-1 a CA-4 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Integración | `tests/seguridad-graphql/introspeccion.test.ts` | CA-1, CA-2, CA-3 |
| Unitario | `tests/seguridad-graphql/introspeccion.test.ts` | CA-4 |
| Estático | `scripts/check-security.ts` | CA-5 |

## Riesgos

- `config.nodeEnv` se lee al importar; la fábrica debe recibir el entorno por parámetro para no
  depender del orden de importación.
- Una landing registrada por defecto en Apollo 4 puede reaparecer al actualizar; el control
  estático lo detecta.

## Orden de commits

1. `spec: 011 introspeccion`
2. `test: 011 introspeccion (rojo)`
3. `feat: 011 introspeccion (verde)`
4. `refactor: 011 introspeccion` (opcional)
