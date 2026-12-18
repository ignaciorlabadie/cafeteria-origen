# Plan de implementación: 004 · Crear pedido

**Rama**: `feature/004-crear-pedido` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Agregar la tabla `mesas` y `pedidos.mesa_id`, sembrar 10 mesas, crear en `pedidos.service` una
función `registrar()` que valida y guarda el pedido de forma atómica, e implementar `crearPedido` y
los tipos `Pedido`, `ItemPedido` y `Mesa` (sin `Mesa.pedidos`). La función REST `crear()` queda como
está hasta el cierre de la Fase 2.

## Contexto técnico

- Sin dependencias nuevas (`zod` ya instalada).
- **Base**: cambio en `docker/initdb/01-esquema.sql` (lo carga también PGlite en los tests).
  Este cambio lo pide la spec, así que cumple la regla 11 de `AGENTS.md`.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | total en el servidor, SQL parametrizado, inserción atómica |
| IV · Dominio | validación de negocio en `pedidos.service.registrar()`; precio con `calcularPrecio()` |
| V · Tipado | mappers `Pedido` → `PedidoFila`, `ItemPedido` → `ItemFila`, `Mesa` → `MesaFila` |

## Estructura

```text
docker/initdb/01-esquema.sql          # CAMBIA: tabla mesas, pedidos.mesa_id, índice
src/inicializar.ts                    # CAMBIA: siembra mesas 1..10 (ON CONFLICT DO NOTHING)
src/tipos.ts                          # CAMBIA: Mesa, PedidoFila, ItemFila
src/services/pedidos.service.ts       # CAMBIA: registrar(), obtenerFila(), itemsDe(), estadoPublico()
codegen.ts                            # CAMBIA: mappers de Pedido, ItemPedido y Mesa
src/graphql/resolvers/
├── Mutation.ts                       # NUEVO: crearPedido
├── Pedido.ts                         # NUEVO: id, mesa, estado, items, total, creadoEn
├── ItemPedido.ts                     # NUEVO: producto, cantidad, subtotal
├── Mesa.ts                           # NUEVO: id, numero
├── pendientes.ts                     # CAMBIA: se quita crearPedido
└── index.ts                          # CAMBIA
tests/graphql/crear-pedido.test.ts    # NUEVO: CA-1 a CA-15
```

## Modelo

```sql
CREATE TABLE IF NOT EXISTS mesas (
    id     SERIAL PRIMARY KEY,
    numero INTEGER NOT NULL UNIQUE CHECK (numero > 0)
);
-- en CREATE TABLE pedidos:
    mesa_id   INTEGER REFERENCES mesas(id),
CREATE INDEX IF NOT EXISTS idx_pedidos_mesa_id ON pedidos(mesa_id);
```

`mesas` va **antes** de `pedidos` en el archivo por la clave foránea. Los permisos de `origen_app`
los da `02-usuario-aplicacion.sql`, que corre después y cubre todas las tablas.

Tipos en `src/tipos.ts`:

```ts
export interface Mesa { id: number; numero: number }
/** Fila de pedidos con el número de mesa (LEFT JOIN). */
export interface PedidoFila extends Pedido { mesa_id: number | null; mesa_numero: number | null }
/** Ítem con la fila completa del producto, para resolver ItemPedido sin otra consulta. */
export interface ItemFila { pedido_id: number; cantidad: number; precio_unitario: Numerico; producto: Producto }
```

## Decisiones

**D1 · Validación en dos capas.** El resolver valida la forma con Zod (cantidades de ítems, rangos,
ids enteros positivos) con los mensajes de la tabla de errores, usando `validar()` de la 002. El
servicio valida contra la base: mesa existente, productos existentes y activos, sin repetidos.
Los errores del servicio son `ErrorValidacion` (ya existe en `src/validacion.ts`); el resolver los
convierte en `entradaInvalida(err.message)`. Los mensajes son fijos.

**D2 · Inserción atómica en una sola sentencia** (`db.query` no tiene transacciones):

```sql
WITH nuevo AS (
  INSERT INTO pedidos (mesa, mesa_id, estado, total)
  VALUES ($1, $2, 'PENDIENTE', $3)
  RETURNING id
)
INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
SELECT nuevo.id, x.producto_id, x.cantidad, x.precio
  FROM nuevo, unnest($4::int[], $5::int[], $6::numeric[]) AS x(producto_id, cantidad, precio)
RETURNING pedido_id
```

Productos y mesa se leen antes con `WHERE id = ANY($1::int[])` (una consulta para todos los
productos, no una por ítem).

**D3 · Estado.** Los pedidos nuevos se guardan con el nombre del enum (`'PENDIENTE'`).
`estadoPublico(valor)` traduce los estados viejos del REST: `'abierto'` → `PENDIENTE`,
`'preparando'` → `EN_PREPARACION`; un valor del enum se devuelve tal cual; cualquier otro lanza un
error interno (dato corrupto). La normalización de la base y el `CHECK` quedan para el cierre de la
Fase 2.

**D4 · Resolución de `Pedido`.** `obtenerFila(id)` hace `LEFT JOIN mesas` y devuelve
`PedidoFila`. `Pedido.mesa` arma `{ id, numero }` desde la fila, sin consulta. `Pedido.items` llama a
`itemsDe(pedidoId)`, que trae ítems y productos con un `JOIN` (una consulta por pedido; la 010 lo
reemplaza por un DataLoader para listas). `total` es `Math.round(Number(total))` y `creadoEn` es
`new Date(creado_en).toISOString()`.

**D5 · `ItemPedido`.** `subtotal = Math.round(Number(precio_unitario) * cantidad)`: usa el precio
**guardado** (histórico), no el actual. `producto` devuelve la fila del producto, que resuelve
`Producto` (002, 003).

**D6 · Mesas en el seed.** `inicializarBase()` inserta los números 1 a 10 con
`ON CONFLICT (numero) DO NOTHING`. `resetear` (001) no borra mesas.

## Riesgos

- **Bases existentes**: sin `down -v` falta la tabla y la app falla. Se avisa en el README y en el PR.
- **Tests del TP4** (`pedidos.test.ts` espera `estado: 'abierto'`): `crear()` del REST no se toca
  (CA-16).

## Verificación

`npm run codegen`, `typecheck`, `npm test`, `test:seguridad`, `check:security`. En Docker:
`docker compose down -v && docker compose up -d --build` y crear un pedido con `curl`.
