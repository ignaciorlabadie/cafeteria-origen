# Plan de implementación: 010 · Sin N+1 con DataLoader

**Rama**: `feature/010-dataloader` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Crear `src/graphql/loaders.ts` con tres loaders por petición y funciones de lote en los servicios.
Los resolvers `Pedido.items`, `ItemPedido.producto` y `Mesa.pedidos` dejan de consultar directo y
usan los loaders. Un test de integración cuenta las consultas SQL.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | loaders por petición; el control de rol queda antes del loader |
| IV · Dominio | las consultas de lote viven en `services/`; los loaders solo las agrupan |
| V · Tipado | `DataLoader<number, Producto \| null>` etc.; `Loaders` deja de ser `Record<string, never>` |

## Estructura

```text
src/services/catalogo.service.ts    # CAMBIA: productosPorIds(ids)
src/services/pedidos.service.ts     # CAMBIA: itemsDePedidos(ids), pedidosDeMesas(claves)
src/tipos.ts                        # CAMBIA: ItemFila sin el producto anidado (producto_id)
src/graphql/loaders.ts              # NUEVO: crearLoaders()
src/graphql/contexto.ts             # CAMBIA: loaders: crearLoaders()
src/graphql/resolvers/
├── Pedido.ts                       # CAMBIA: items vía loader
├── ItemPedido.ts                   # CAMBIA: producto vía loader
└── Mesa.ts                         # CAMBIA: pedidos vía loader (después de requiereRol)
tests/graphql/arnes.ts              # CAMBIA: contextoDe() con crearLoaders()
tests/graphql/dataloader.test.ts    # NUEVO: CA-1 a CA-7
```

## Modelo

```ts
export interface Loaders {
  productoPorId: DataLoader<number, Producto | null>;
  itemsPorPedido: DataLoader<number, ItemFila[]>;
  /** Clave: `${mesaId}|${estado ?? ''}` */
  pedidosPorMesa: DataLoader<string, PedidoFila[]>;
}
```

## Decisiones

**D1 · Productos.** `productosPorIds(ids)`: `SELECT * FROM productos WHERE id = ANY($1::int[])`. Sin
filtro de `activo`: un ítem viejo puede apuntar a un producto desactivado y tiene que seguir
mostrándose. El loader mapea las filas a un `Map` y devuelve `ids.map((id) => mapa.get(id) ?? null)`
(CA-7).

**D2 · Ítems.** `itemsDePedidos(ids)`: `SELECT pedido_id, producto_id, cantidad, precio_unitario
FROM pedido_items WHERE pedido_id = ANY($1::int[]) ORDER BY pedido_id, id`; se agrupan por pedido.
Un pedido sin ítems recibe `[]`.

**D3 · Pedidos por mesa.** Las claves se agrupan por estado (en una petición normalmente hay un solo
estado). Para cada estado distinto: `SELECT … FROM pedidos LEFT JOIN mesas … WHERE mesa_id =
ANY($1::int[]) [AND estado = ANY($2::text[])] ORDER BY creado_en, id`. Con un estado, es una sola
consulta (CA-3).

**D4 · Cambio de `ItemFila` (004).** En la 004 el ítem traía el producto con un `JOIN`. Acá pasa a
traer `producto_id` y el producto lo resuelve el loader. Es un refactor interno: los tests de la 004
no cambian porque el contrato es el mismo.

**D5 · Por petición.** `crearContexto` llama a `crearLoaders()` en cada petición. El arnés también,
en cada `contextoDe()`.

**D6 · Medición (CA-1, CA-2).** El test crea los pedidos, llama a `reiniciarContador()`, ejecuta la
operación con el arnés y lee `consultasEjecutadas()`. Los resolvers de autorización no consultan la
base (la sesión está en memoria), así que no suman.

## Riesgos

- Orden de los resultados de lote: DataLoader exige el mismo orden que las claves; el mapeo con `Map`
  lo garantiza (CA-7).

## Verificación

`npm test`; anotar en `REST-VS-GRAPHQL.md` las consultas de la cola con 20 pedidos (antes y después).
