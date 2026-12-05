# Plan técnico: NNN — Nombre

## Enfoque

Cómo se implementa la spec sin mover lógica de negocio a los resolvers.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | … |
| `src/graphql/resolvers/…` | … |
| `src/services/…` | … |
| `tests/…` | … |

## Cambios de esquema o datos

Migraciones SQL, seeds, backfill o compatibilidad con datos del TP4.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | … | … |
| Resolvers | … | … |
| Integración | … | … |
| Seguridad | … | … |
| E2E | … | … |

## Riesgos

- …

## Orden de commits

1. `spec: NNN nombre`
2. `test: NNN nombre (rojo)`
3. `feat: NNN nombre (verde)`
4. `refactor: NNN nombre` (solo si hace falta)
