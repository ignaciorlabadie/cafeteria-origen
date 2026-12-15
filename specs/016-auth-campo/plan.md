# Plan de implementación: 016 · Autorización por campo (falla 30)

**Rama**: `feature/016-auth-campo` | **Fecha**: 2026-12-08 | **Spec**: [spec.md](./spec.md)

## Resumen

La 016 es una spec de **auditoría**: el control de rol de `Mesa.pedidos` vive en la 006. Esta spec
agrega la batería de seguridad por campo (`npm run test:seguridad`), un control estático `GQL-13` en
`check:security` y la reflexión de la falla 30. No agrega lógica de dominio ni cambia el SDL.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| II · TDD trazable | rojo = test + control que fallan sin la 006; verde = guard de la 006 + `GQL-13` |
| III · Seguridad | autorización en el campo `Mesa.pedidos`, no solo en la raíz (falla 30) |
| IV · Dominio | sin reglas nuevas; solo se audita el guard existente |
| VI · Pirámide | integración de resolvers con el arnés de la 001 |

## Estructura

```text
tests/graphql/seguridad-auth-campo.test.ts   # NUEVO: CA-1 a CA-8
scripts/check-security.ts                    # CAMBIA: control GQL-13
package.json                                 # CAMBIA: test:seguridad incluye el test nuevo
SEGURIDAD-GRAPHQL.md                         # CAMBIA: falla 30