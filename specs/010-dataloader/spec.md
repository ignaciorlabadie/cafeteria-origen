# Especificación: 010 — Sin N+1 con DataLoader

**Rama**: `feature/010-dataloader`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 10 — Sin N+1
**Depende de**: 004 (pedidos), 005 (seguir pedido), 006 (cola), 008 (sesión)

## 1. Contexto

Una consulta que trae 20 pedidos con sus productos y sus mesas no puede hacer una consulta SQL por
ítem. `src/db.ts` ya expone `contarConsultas()` y `reiniciarContador()` para demostrarlo: cada
llamada a `query()` incrementa el contador.

Esta spec agrega `src/graphql/loaders.ts` y conecta los resolvers de relaciones a loaders por
request. El objetivo medible es un **presupuesto exacto de consultas que no depende de la cantidad
de pedidos**:

| Cómo se ejecuta | Consultas | Detalle |
|---|---|---|
| `server.executeOperation` (contexto armado en el test) | **4** | pedidos, ítems, productos, mesas |
| `POST /graphql` con sesión de BARISTA | **5** | las 4 anteriores + la lectura de sesión del contexto (008) |

## 2. Criterios de aceptación

### CA-1 — Conteo exacto e independiente de N

- **Dado** 20 pedidos creados con el helper de test `crearPedidosDePrueba(20)` (el seed de
  `sembrar` de 004 tiene pocos pedidos y no alcanza), cada uno con 2 ítems y su mesa, y un
  contexto de BARISTA armado en el test.
- **Cuando** se ejecuta con `server.executeOperation`
  `pedidos { id mesa { numero } items { cantidad producto { nombre } } }`.
- **Entonces** `contarConsultas()` vale exactamente **4**.
- **Y** la misma consulta con `crearPedidosDePrueba(2)` hace la misma cantidad de consultas que con
  20.

### CA-2 — Deduplicación

- **Dado** los loaders de `crearLoaders()`.
- **Cuando** se llama varias veces a `productoPorId.load(5)` y a `mesaPorId.load(4)` en el mismo
  tick.
- **Entonces** se ejecuta una sola consulta por loader y todas las promesas devuelven el mismo
  objeto.

### CA-3 — Batching

- **Dado** 20 llamadas a `productoPorId.load(id)` con 5 ids distintos.
- **Cuando** se resuelven.
- **Entonces** se hace **una** consulta con `WHERE id = ANY($1)` y no 20.

### CA-4 — Loaders por request

- **Dado** dos operaciones consecutivas.
- **Cuando** la segunda consulta los mismos ids.
- **Entonces** la segunda vuelve a consultar la base (los loaders se crean de nuevo y no
  reutilizan la caché de la primera).
- **Y** dos operaciones concurrentes no comparten instancias de loaders.

### CA-5 — Mesa.pedidos batcheable y con clave estable

- **Dado** varias mesas en una misma consulta.
- **Cuando** se resuelve `Mesa.pedidos` sin filtro de estado.
- **Entonces** los pedidos se traen en **una** consulta agrupados por `mesa_id`.
- **Y** dos `pedidosPorMesa.load({ mesaId: 1 })` con objetos distintos se resuelven con una sola
  clave (`cacheKeyFn`) y una sola consulta.

### CA-6 — Sin datos viejos después de una mutación

- **Dado** una sesión de BARISTA y la mesa 4.
- **Cuando** una sola operación ejecuta en orden
  `a: crearPedido(input: { mesaId: 4, ... }) { id mesa { pedidos { id } } }` y
  `b: crearPedido(input: { mesaId: 4, ... }) { id mesa { pedidos { id } } }`.
- **Entonces** `b.mesa.pedidos` incluye los ids de `a` y de `b`.
- **Y** esto se logra porque `crearPedido` y `cambiarEstadoPedido` llaman a
  `contexto.loaders.pedidosPorMesa.clearAll()` después de escribir.

### CA-7 — Errores de loader

- **Dado** un id que no existe en la base.
- **Cuando** `productoPorId` o `mesaPorId` lo resuelve junto a ids válidos.
- **Entonces** devuelve `null` para ese id y los demás resultados del lote no cambian.
- **Y** un error de base se propaga como `INTERNAL_SERVER_ERROR` genérico, sin SQL.

### CA-8 — El contador es reproducible

- **Dado** la suite de tests.
- **Cuando** un test llama a `reiniciarContador()` antes de la operación.
- **Entonces** `contarConsultas()` vale 0 y dos ejecuciones iguales dan el mismo conteo.

### CA-9 — Conteo de consultas por HTTP (integración)

- **Dado** la app en `NODE_ENV=test` con PGlite y la base reiniciada.
- **Y** un `beforeEach` que, en este orden: hace login como BARISTA, crea los pedidos con
  `crearPedidosDePrueba(n)` y **después** llama a `reiniciarContador()`.
- **Cuando** un test de Supertest envía a `POST /graphql` la consulta de la cola con pedidos, ítems,
  productos y mesas.
- **Entonces** `contarConsultas()` vale exactamente **5** (4 + la lectura de sesión).
- **Y** con `n = 2` y con `n = 20` el conteo es el mismo.
- **Y** la app corre en el mismo proceso que el test, así que el contador se lee directamente; no
  se expone por HTTP.
- **Y** es el test de N+1 que el PDF ubica en el nivel de integración HTTP.

## 3. Contrato SDL

No cambia el esquema. Solo cambia cómo se resuelven `Pedido.items`, `Pedido.mesa`,
`ItemPedido.producto` y `Mesa.pedidos`.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Id inexistente en un loader | — | `null` para ese campo |
| Error de base no previsto | `INTERNAL_SERVER_ERROR` | `Error interno del servidor.` |

## 5. Diseño

### Loaders

`src/graphql/loaders.ts`:

```ts
interface ClavePedidosPorMesa {
  mesaId: number;
  estado?: EstadoPedido;
}

interface Loaders {
  productoPorId: DataLoader<number, Producto | null>;
  mesaPorId: DataLoader<number, Mesa | null>;
  itemsPorPedido: DataLoader<number, PedidoItem[]>;
  pedidosPorMesa: DataLoader<ClavePedidosPorMesa, Pedido[], string>;
}

export function crearLoaders(): Loaders;
```

- `crearLoaders()` devuelve instancias nuevas cada vez que se llama.
- `productoPorId` y `mesaPorId` usan `WHERE id = ANY($1)` y devuelven `null` para los ids que no
  aparecen.
- `itemsPorPedido` usa `WHERE pedido_id = ANY($1)`, agrupa por `pedido_id` y devuelve `[]` para
  los pedidos sin ítems.
- `pedidosPorMesa`:
  - `cacheKeyFn: (k) => JSON.stringify([k.mesaId, k.estado ?? null])`;
  - la función de lote agrupa las claves por `estado` y hace **una consulta por estado distinto**:
    `WHERE mesa_id = ANY($1) AND ($2::text IS NULL OR estado = $2) ORDER BY creado_en, id`. El
    caso típico (un solo filtro en la operación) es una sola consulta;
  - 014 amplía la clave con `limit` y `offset`.
- Cada función de lote devuelve los resultados en el mismo orden que las claves recibidas.

### Contexto

- `contexto.ts` llama a `crearLoaders()` en cada request y los expone en `contexto.loaders`.

### Resolvers

- `Pedido.items`: `contexto.loaders.itemsPorPedido.load(padre.id)`.
- `Pedido.mesa`: `null` si `padre.mesa_id` es `null`; si no,
  `contexto.loaders.mesaPorId.load(padre.mesa_id)`.
- `ItemPedido.producto`: `contexto.loaders.productoPorId.load(padre.producto_id)`.
- `Mesa.pedidos`: primero `exigirRol` (006 y 016) y después
  `contexto.loaders.pedidosPorMesa.load({ mesaId: padre.id, estado })`.

### Invalidación

- `crearPedido` y `cambiarEstadoPedido` llaman a `contexto.loaders.pedidosPorMesa.clearAll()`
  después de escribir (CA-6).
- `crearPedido` devuelve el pedido recién creado desde el servicio, sin pasar por un loader.
- `productoPorId`, `mesaPorId` e `itemsPorPedido` no se invalidan: ninguna mutación de esta API
  cambia productos, mesas ni los ítems de un pedido existente.

### Riesgos de seguridad

- El loader no reemplaza la autorización: `Mesa.pedidos` valida el rol en el resolver antes de
  llamar al loader.
- El SQL de los loaders es parametrizado (`ANY($1)`).
- La caché por request no debe filtrar datos entre usuarios concurrentes (CA-4).
- Un loader que ignora el estado podría devolver pedidos que el filtro pidió excluir.

## 6. Autorización

No cambia. `Mesa.pedidos` conserva el control de rol de 006 y 016.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Escribir el helper `crearPedidosDePrueba(n)` y un esqueleto de `loaders.ts`.
2. Escribir los tests de CA-1 a CA-9 y verlos fallar.
3. Implementar los cuatro loaders, el contexto, los resolvers de relación y la invalidación.

## 8. Fuera de alcance

- Caché entre requests.
- Loaders de reportes.
- Optimización de la consulta de catálogo (no tiene relaciones anidadas).
- Paginación de `Mesa.pedidos` (014).

## 9. Decisiones y preguntas resueltas

- Presupuesto: **4** consultas sin sesión (`executeOperation`) y **5** con sesión (HTTP), y la
  cantidad no depende de N. Un número exacto detecta cualquier consulta de más.
- Los loaders se crean siempre por request; nunca se guardan en el servidor.
- Los loaders no reemplazan la autorización.
- CA-9 cuenta consultas con Supertest en el mismo proceso; nunca expone el contador por HTTP.
- La invalidación es `clearAll()` de `pedidosPorMesa` en las mutaciones que crean o cambian
  pedidos.
- 014 amplía la clave de `pedidosPorMesa` con `limit`/`offset`; la estrategia de lote de esta spec
  se mantiene.
