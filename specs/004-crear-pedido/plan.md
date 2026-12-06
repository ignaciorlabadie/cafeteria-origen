# Plan técnico: 004 — Crear pedido

## Enfoque

Migrar el modelo de mesas y estados, agregar una transacción real en la capa de datos y mover la
creación del pedido a un servicio delgado. El resolver valida con Zod y llama al servicio.

## Archivos

| Archivo | Cambio |
|---|---|
| `docker/initdb/01-esquema.sql` | `mesas`, `pedidos.mesa_id`, estados y backfill |
| `docker/initdb/02-migracion-tp-final.sql` | Migración para volúmenes existentes |
| `src/inicializar.ts` | Seed idempotente de mesas 1 a 12 |
| `src/db.ts` | `transaccion(fn)` para `pg` y PGlite |
| `src/services/pedidos.service.ts` | `crear`, `listarMesas`, mapeo de estados |
| `src/graphql/schema.graphql` | `EstadoPedido`, `Mesa`, `Pedido`, inputs, `crearPedido`, `mesas` |
| `src/graphql/resolvers/mutation.ts` | `crearPedido` |
| `src/graphql/resolvers/query.ts` | `mesas` |
| `src/graphql/resolvers/pedido.ts` | `mesa`, `estado`, `creadoEn` |
| `src/graphql/resolvers/test.ts` | `sembrar` con pedidos, ítems y mesas de ejemplo |
| `tests/graphql/pedidos-crear.test.ts` | CA-1 a CA-13 |
| `tests/graphql/sembrar.test.ts` | CA-14 (datos deterministas e idempotencia) |

## Cambios de esquema o datos

```sql
CREATE TABLE IF NOT EXISTS mesas (
  id     SERIAL PRIMARY KEY,
  numero INTEGER NOT NULL UNIQUE
);

ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS mesa_id INTEGER REFERENCES mesas(id);
UPDATE pedidos p SET mesa_id = m.id
  FROM mesas m
 WHERE p.mesa IS NOT NULL AND p.mesa_id IS NULL AND p.mesa = m.numero::text;
UPDATE pedidos SET estado = 'PENDIENTE' WHERE estado = 'abierto';
```

La columna `pedidos.mesa` no se elimina hasta 019. `inicializarBase()` inserta las mesas 1 a 12.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/pedidos-validacion.test.ts` | CA-3, CA-4, CA-5, CA-7 |
| Integración | `tests/graphql/pedidos-crear.test.ts` | CA-1, CA-2, CA-6, CA-8, CA-9, CA-10, CA-11, CA-12 |
| Seguridad | `tests/graphql/pedidos-seguridad.test.ts` | CA-13 y falla 9 |
| Integración | `tests/graphql/sembrar.test.ts` | CA-14 |
| E2E | Se completa en 019 | Recorrido de cliente |

La atomicidad (CA-8) se prueba forzando un producto inexistente después de uno válido y contando
filas antes y después.

`sembrar` (CA-14) se prueba dos veces seguidas sobre la misma base para verificar idempotencia. Los
E2E de 019–021 dependen de este seed. El test de N+1 de 010 genera sus propios 20 pedidos.

## Riesgos

- `BEGIN`/`COMMIT` sobre el pool de `pg` sin un cliente fijo no es una transacción. El helper
  `transaccion()` es obligatorio.
- PGlite usa una conexión única; el helper debe funcionar igual en ambos motores.
- El backfill de `mesa` texto solo cubre números; los valores no numéricos se dejan en `null`.
- La migración de estados debe ejecutarse antes de agregar cualquier `CHECK`.
- El REST viejo sigue usando `mesa` texto hasta 019.
- `sembrar` debe limpiar pedidos e ítems antes de insertar; si no, dos corridas duplican filas y los
  totales de los E2E dejan de ser deterministas.

## Orden de commits

1. `spec: 004 crear pedido`
2. `test: 004 crear pedido (rojo)`
3. `feat: 004 crear pedido (verde)`
4. `refactor: 004 crear pedido` (solo si hace falta)
