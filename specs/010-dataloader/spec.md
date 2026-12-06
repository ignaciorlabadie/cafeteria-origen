# Especificación: 010 — Sin N+1 con DataLoader

**Rama**: `feature/010-dataloader`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 10 — Sin N+1
**Depende de**: 004 (pedidos), 005 (seguir pedido), 006 (cola)

## 1. Contexto

Una consulta que trae 20 pedidos con sus productos y sus mesas no puede hacer una consulta SQL por
ítem. `src/db.ts` ya expone `contarConsultas()` y `reiniciarContador()` para demostrarlo.

Esta spec agrega `src/graphql/loaders.ts` y conecta los resolvers de relaciones a loaders por
request. El objetivo medible: **≤ 6 consultas** para 20 pedidos con ítems, productos y mesas.

## 2. Criterios de aceptación

### CA-1 — Conteo acotado

- **Dado** 20 pedidos creados por el helper de test `crearPedidosDePrueba(20)` (el seed de
  `sembrar` de 004 tiene pocos pedidos y no alcanza), cada uno con 2 ítems y su mesa.
- **Cuando** se consulta `pedidos { id mesa { numero } items { cantidad producto { nombre } } }`.
- **Entonces** se ejecutan **como máximo 6** consultas SQL en total, independientemente de la
  cantidad de pedidos o ítems.

### CA-2 — Deduplicación

- **Dado** varios pedidos que comparten el mismo producto y la misma mesa.
- **Cuando** se resuelven sus campos.
- **Entonces** ese producto y esa mesa se piden una sola vez por request.

### CA-3 — Batching

- **Dado** 20 ítems que referencian 5 productos distintos.
- **Cuando** se resuelven los productos.
- **Entonces** se hace una consulta con `WHERE id = ANY($1)` y no 20 consultas.

### CA-4 — Loaders por request

- **Dado** dos requests consecutivos.
- **Cuando** el segundo consulta los mismos ids.
- **Entonces** los loaders se crean de nuevo y no reutilizan caché del primero.
- **Y** dos requests concurrentes no comparten instancias ni datos.

### CA-5 — Mesa.pedidos batcheable

- **Dado** varias mesas en una misma consulta.
- **Cuando** se resuelve `Mesa.pedidos`.
- **Entonces** los pedidos se agrupan por `mesa_id` en una sola consulta.

### CA-6 — Sin datos viejos en la misma operación

- **Dado** una mutación que cambia el estado o crea un pedido en la misma operación GraphQL.
- **Cuando** después se lee el campo afectado.
- **Entonces** el loader no devuelve una versión previa al cambio.

### CA-7 — Errores de loader

- **Dado** un id que no existe en la base.
- **Cuando** el loader lo resuelve.
- **Entonces** devuelve `null` para ese id, sin romper el resto del lote.
- **Y** un error de base se propaga como `INTERNAL_SERVER_ERROR` genérico, sin SQL.

### CA-8 — El contador no se altera por los tests

- **Dado** la suite de tests.
- **Cuando** un test usa `reiniciarContador()`.
- **Entonces** el contador vuelve a cero y el conteo de CA-1 es reproducible.

### CA-9 — Conteo de consultas por HTTP (integración)

- **Dado** la app en `NODE_ENV=test` con PGlite, la base reiniciada y 20 pedidos creados con
  `crearPedidosDePrueba(20)`.
- **Cuando** un test de Supertest envía a `POST /graphql`, con sesión de BARISTA, la consulta de la
  cola con pedidos, ítems, productos y mesas.
- **Entonces** el test cuenta las consultas SQL con `contarConsultas()` y verifica que sean
  **como máximo 6**, igual que en CA-1, sin depender de la cantidad de pedidos.
- **Y** la app corre en el mismo proceso que el test, así que el contador se lee directamente; no
  se expone por HTTP.
- **Y** `beforeEach` ejecuta `reiniciarContador()` después del login, para no contar las consultas
  de la sesión.
- **Y** es el test de N+1 que el PDF ubica en el nivel de integración HTTP.

## 3. Contrato SDL

No cambia el esquema. Solo cambia cómo se resuelven `Pedido.items`, `Pedido.mesa`, `ItemPedido.producto`
y `Mesa.pedidos`.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Id inexistente en un loader | — | `null` para ese campo |
| Error de base no previsto | `INTERNAL_SERVER_ERROR` | `Error interno del servidor.` |

## 5. Diseño

### Loaders

`src/graphql/loaders.ts`:

```ts
interface Loaders {
  productoPorId: DataLoader<number, Producto | null>;
  mesaPorId: DataLoader<number, Mesa | null>;
  itemsPorPedido: DataLoader<number, PedidoItem[]>;
  pedidosPorMesa: DataLoader<{ mesaId: number; estado?: EstadoPedido }, Pedido[]>;
}
```

- `crearLoaders()` devuelve instancias nuevas por request.
- `productoPorId` y `mesaPorId` usan `WHERE id = ANY($1)`.
- `itemsPorPedido` usa `WHERE pedido_id = ANY($1)` y agrupa por `pedido_id`.
- `pedidosPorMesa` agrupa por `mesa_id` y aplica el filtro de estado en el mismo lote.
- Cada loader ordena los ids, deduplica y devuelve en el orden solicitado.

### Contexto

- `contexto.ts` llama a `crearLoaders()` en cada request y los expone en `loaders`.

### Resolvers

- `Pedido.items`: `contexto.loaders.itemsPorPedido.load(padre.id)`.
- `Pedido.mesa`: `contexto.loaders.mesaPorId.load(padre.mesa_id)`.
- `ItemPedido.producto`: `contexto.loaders.productoPorId.load(padre.producto_id)`.
- `Mesa.pedidos`: `contexto.loaders.pedidosPorMesa.load({ mesaId, estado })`.

### Invalidación

- Los loaders viven por request. Si una mutación modifica datos y la misma operación luego lee, se
  usa `clear()` sobre la clave afectada, o se documenta que las mutaciones no devuelven datos
  cacheados.
- `crearPedido` devuelve el pedido recién creado desde el servicio, sin pasar por un loader.

### Riesgos de seguridad

- El loader no debe saltarse la autorización: `Mesa.pedidos` sigue validando rol en el resolver.
- El SQL de los loaders es `ANY($1)`, parametrizado.
- La caché por request no debe filtrar datos entre usuarios concurrentes.
- Un loader que ignora el estado podría devolver pedidos que el filtro pidió excluir.

## 6. Autorización

No cambia. `Mesa.pedidos` conserva el control de rol de 006 y 016.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Crear `loaders.ts` con cuatro loaders.
2. Conectarlos en el contexto y en los resolvers de relación.
3. Escribir el test de conteo con 20 pedidos.
4. Probar deduplicación, aislamiento y filtro por estado.
5. Escribir el test de integración HTTP de CA-9 con `contarConsultas()`.

## 8. Fuera de alcance

- Caché entre requests.
- Loaders de reportes.
- Optimización de la consulta de catálogo (no tiene relaciones anidadas).

## 9. Decisiones y preguntas resueltas

- El límite de 6 consultas es un presupuesto: 1 de pedidos, 1 de mesas, 1 de ítems, 1 de productos
  y margen para el contexto o una consulta auxiliar.
- Los loaders se crean siempre por request; nunca se guardan en el servidor.
- Los loaders no reemplazan la autorización.
- CA-9 cuenta consultas con Supertest en el mismo proceso; nunca expone el contador por HTTP.
- El presupuesto de 6 consultas se mide con una consulta de `pedidos` (`limit` ≤ 50 por 014).
