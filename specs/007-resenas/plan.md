# Plan técnico: 007 — Reseñas

## Enfoque

Reutilizar el servicio de comentarios, agregar el vínculo con la cuenta y tomar el autor del
contexto. La validación de entrada vive en el resolver con Zod; el servicio repite la validación
por defensa en profundidad.

## Archivos

| Archivo | Cambio |
|---|---|
| `docker/initdb/01-esquema.sql` | `comentarios.usuario_id` |
| `docker/initdb/02-migracion-tp-final.sql` | `ALTER TABLE` para volúmenes existentes |
| `src/graphql/schema.graphql` | `Resena`, `resenas`, `crearResena` |
| `src/graphql/resolvers/query.ts` | `resenas` |
| `src/graphql/resolvers/mutation.ts` | `crearResena` |
| `src/graphql/resolvers/resena.ts` | `creadaEn` |
| `src/services/comentarios.service.ts` | `usuario_id`, `puntaje` |
| `tests/graphql/resenas.test.ts` | CA-1 a CA-8 |

## Cambios de esquema o datos

```sql
ALTER TABLE comentarios ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id);
```

No se borran reseñas viejas; quedan sin `usuario_id`.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/resenas-validacion.test.ts` | CA-3, CA-4 |
| Integración | `tests/graphql/resenas.test.ts` | CA-1, CA-2, CA-5, CA-6 |
| Seguridad | `tests/graphql/resenas.test.ts` | CA-7, CA-8 |

## Riesgos

- Si el resolver acepta `autor`, la suplantación vuelve. El esquema no debe declararlo.
- `trim` antes de medir evita que 500 espacios cuenten como texto válido.
- PGlite necesita la columna nueva en el DDL para los tests, no solo la migración.

## Orden de commits

1. `spec: 007 resenas`
2. `test: 007 resenas (rojo)`
3. `feat: 007 resenas (verde)`
4. `refactor: 007 resenas` (solo si hace falta)
