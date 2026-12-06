# Especificación: 004 — Crear pedido

**Rama**: `feature/004-crear-pedido`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 4 — Crear pedido (falla 9 del TP4)
**Depende de**: 002 (productos y precios), 003 (precio del dominio)

## 1. Contexto

`crearPedido` reemplaza al `POST /api/pedidos` del TP4. Acepta una mesa opcional y entre 1 y 20
ítems, valida cada cantidad como entero entre 1 y 20, busca los productos en la base, calcula el
total en el servidor y guarda el pedido en estado `PENDIENTE`.

El pedido puede crearse sin sesión: el cliente anónimo es un caso de uso central del TP3. Si hay
sesión, se guarda el usuario como `cliente` interno; no se expone en el esquema.

Esta spec también introduce la tabla `mesas`, la columna `pedidos.mesa_id` y la query `mesas`, que
el front necesita para elegir una mesa.

## 2. Criterios de aceptación

### CA-1 — Pedido de referencia

- **Dado** el catálogo y las mesas sembradas.
- **Cuando** se ejecuta `crearPedido` con mesa 4, 2 unidades del producto 5 y 1 del producto 19.
- **Entonces** devuelve `estado: PENDIENTE`, `total: 17220` y `mesa.numero: 4`.

### CA-2 — Mesa opcional

- **Dado** un pedido sin `mesaId`.
- **Cuando** se crea.
- **Entonces** se guarda con `mesa_id = null` y `Pedido.mesa` devuelve `null` (para retirar en la
  barra).

### CA-3 — Cantidad de ítems

- **Dado** un pedido con 1 ítem.
- **Cuando** se crea.
- **Entonces** se acepta.
- **Y** con 20 ítems se acepta.
- **Y** con 0 o 21 ítems devuelve `BAD_USER_INPUT` sin crear nada.

### CA-4 — Cantidad por ítem

- **Dado** un ítem con `cantidad` entera entre 1 y 20.
- **Cuando** se crea el pedido.
- **Entonces** se acepta.
- **Y** con `0`, `-1`, `21`, `1.5`, `"2"`, `null` o ausente devuelve `BAD_USER_INPUT` con el
  mensaje `La cantidad debe estar entre 1 y 20.` o el error de validación correspondiente.

### CA-5 — Producto inexistente o inactivo

- **Dado** un `productoId` que no existe o está inactivo.
- **Cuando** se crea el pedido.
- **Entonces** devuelve `BAD_USER_INPUT` con `El producto solicitado no existe.` y no crea el
  pedido ni sus ítems.

### CA-6 — Mesa inexistente

- **Dado** un `mesaId` que no existe.
- **Cuando** se crea el pedido.
- **Entonces** devuelve `BAD_USER_INPUT` con `La mesa solicitada no existe.`.

### CA-7 — Total calculado en el servidor

- **Dado** un pedido con precios de catálogo.
- **Cuando** se crea.
- **Entonces** `total` es la suma de `calcularPrecio(producto) × cantidad`.
- **Y** el cliente no puede enviar `precio`, `subtotal` ni `total`: esos campos no existen en el
  input y un campo extra es rechazado por GraphQL con `BAD_USER_INPUT`.

### CA-8 — Atomicidad

- **Dado** un pedido con un primer ítem válido y un segundo ítem con producto inexistente.
- **Cuando** se crea.
- **Entonces** no queda ningún pedido ni ningún ítem en la base.

### CA-9 — Ítems repetidos

- **Dado** un pedido con el mismo `productoId` en dos renglones.
- **Cuando** se crea.
- **Entonces** se aceptan ambos renglones y el total suma las dos cantidades.

### CA-10 — Fecha y persistencia

- **Dado** un pedido creado.
- **Cuando** se consulta la fila en la base.
- **Entonces** `estado` es `PENDIENTE`, `total` coincide y `creado_en` existe.
- **Y** `creadoEn` se devuelve como ISO 8601.

### CA-11 — Lista de mesas

- **Dado** las mesas sembradas.
- **Cuando** se consulta `mesas`.
- **Entonces** devuelve `id` y `numero`, ordenadas por número, sin exigir sesión.

### CA-12 — Cliente anónimo y cliente con sesión

- **Dado** una petición sin cookie.
- **Cuando** crea un pedido.
- **Entonces** se crea igual.
- **Y** con una sesión de `cliente`, el pedido guarda el usuario como cliente interno sin
  exponerlo en el esquema.

### CA-13 — Inyección SQL

- **Dado** un `mesaId` o `productoId` con payload de inyección.
- **Cuando** se crea el pedido.
- **Entonces** el payload no altera la consulta ni crea datos inesperados.

### CA-14 — Datos de prueba para los E2E

- **Dado** `NODE_ENV=test` y la base reiniciada con `Mutation.resetear`.
- **Cuando** se ejecuta `Mutation.sembrar`.
- **Entonces** deja usuarios con credenciales conocidas (`SEED_*_PASSWORD`), el catálogo y las mesas
  1 a 12, más al menos dos pedidos con ítems en estados distintos.
- **Y** es idempotente: ejecutarla dos veces deja los mismos datos y no falla.
- **Y** fuera de `NODE_ENV=test` no existe, como garantiza 001 CA-9.
- **Y** los E2E de 019–021 consumen estos datos para partir siempre del mismo estado. El test de
  N+1 de 010 no depende de este seed: genera sus propios 20 pedidos.

## 3. Contrato SDL

```graphql
enum EstadoPedido {
  PENDIENTE
  EN_PREPARACION
  LISTO
  ENTREGADO
  CANCELADO
}

type Mesa {
  id: ID!
  numero: Int!
}

type Pedido {
  id: ID!
  mesa: Mesa
  estado: EstadoPedido!
  total: Int!
  creadoEn: String!
}

input ItemPedidoInput {
  productoId: ID!
  cantidad: Int!
}

input NuevoPedidoInput {
  mesaId: Int
  items: [ItemPedidoInput!]!
}

type Query {
  mesas: [Mesa!]!
}

type Mutation {
  crearPedido(input: NuevoPedidoInput!): Pedido!
}
```

`Pedido.items`, `Mesa.pedidos`, `pedido(id)` y `pedidos` se agregan en 005 y 006.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| `items` vacío o más de 20 | `BAD_USER_INPUT` | `El pedido debe tener entre 1 y 20 ítems.` |
| `cantidad` fuera de 1..20 o no entera | `BAD_USER_INPUT` | `La cantidad debe estar entre 1 y 20.` |
| `productoId` inválido, inexistente o inactivo | `BAD_USER_INPUT` | `El producto solicitado no existe.` |
| `mesaId` inválido o inexistente | `BAD_USER_INPUT` | `La mesa solicitada no existe.` |
| Campo extra en el input | `BAD_USER_INPUT` | Error de validación de GraphQL |
| Payload SQLi | — | Sin efecto |

## 5. Diseño

### Resolvers

- `Mutation.crearPedido`: valida `input` con Zod, obtiene el usuario de `contexto` (puede ser
  `null`), llama a `pedidos.crear` y devuelve el pedido.
- `Query.mesas`: llama a `pedidos.listarMesas` o `mesas.listar`.
- `Pedido.mesa`: si `mesa_id` es `null` devuelve `null`; si no, carga la mesa (loader en 010).
- `Pedido.estado`: mapea el text de la base al enum.
- `Pedido.creadoEn`: `new Date(creado_en).toISOString()`.

### Servicios

- `pedidos.crear({ mesaId, items, cliente })`:
  1. valida con Zod y helpers de `validacion.ts`;
  2. busca todos los productos en una sola consulta (`WHERE id = ANY($1)`);
  3. rechaza si falta alguno o está inactivo;
  4. calcula `total` con `calcularPrecio()`;
  5. abre una transacción, inserta `pedidos` y `pedido_items` con `precio_unitario`, y confirma;
  6. devuelve el pedido con sus ítems.
- `pedidos.listarMesas()`: `SELECT id, numero FROM mesas ORDER BY numero`.
- `db.transaccion(fn)`: nuevo helper en `src/db.ts`; con `pg` toma un cliente del pool y con
  PGlite usa la conexión única. Sin esto, `BEGIN`/`COMMIT` no son seguros con el pool.
- `inicializarBase()` siembra las mesas 1 a 12 con `ON CONFLICT (numero) DO NOTHING`.

### Migración

- `docker/initdb/01-esquema.sql`: `CREATE TABLE IF NOT EXISTS mesas`, `ALTER TABLE pedidos ADD
  COLUMN IF NOT EXISTS mesa_id INTEGER REFERENCES mesas(id)`, backfill de `mesa` texto a
  `mesa_id`, y `UPDATE pedidos SET estado = 'PENDIENTE' WHERE estado = 'abierto'`.
- `docker/initdb/02-migracion-tp-final.sql`: mismo cambio para volúmenes existentes; el README
  indica cómo aplicarlo o hacer `docker compose down -v`.
- La columna `mesa` texto se conserva hasta 019 para no romper el REST transitorio.

### Datos de prueba (`Mutation.sembrar`)

- 001 declara `sembrar` en `schema.test.graphql`; esta spec la implementa.
- Como `schema.graphql` pasa a declarar `type Mutation` (con `crearPedido`), se quita del SDL de
  test la declaración base con `_vacio` y queda solo `extend type Mutation { resetear sembrar }`.
- Reutiliza `inicializarBase()` (usuarios con `SEED_*_PASSWORD`, catálogo y mesas 1 a 12) y luego
  reemplaza los pedidos de ejemplo por un conjunto fijo.
- Antes de insertar, limpia `pedido_items` y `pedidos` para que sea idempotente.
- Siembra al menos: un pedido en `PENDIENTE`, uno en `EN_PREPARACION` y uno en `LISTO`, con ítems
  que cubran distintos tipos de producto.
- No crea reseñas: esa tabla aparece en 007 y su seed se agrega ahí si hace falta.
- Solo se registra con `NODE_ENV=test`; en producción la mutación no existe.

### Validación con Zod

```ts
const itemSchema = z.object({
  productoId: z.coerce.number().int().positive(),
  cantidad: z.number().int().min(1).max(20),
});

const pedidoSchema = z.object({
  mesaId: z.number().int().positive().nullish(),
  items: z.array(itemSchema).min(1).max(20),
});
```

Zod se ejecuta antes de tocar la base; el error se convierte en `BAD_USER_INPUT`.

### Riesgos de seguridad

- Falla 9 del TP4: cantidades negativas, cero, enormes o no enteras.
- Sobreposteo: el cliente no puede enviar precios ni totales.
- Inyección SQL: `mesaId` y `productoId` van como parámetros.
- Un pedido a medias por un fallo de inserción: se resuelve con transacción.
- La mesa y el producto se validan contra la base, no contra lo que diga el cliente.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `crearPedido` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `mesas` | ✅ | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Migración de mesas, `mesa_id` y estados; seed de 12 mesas.
2. Helper de transacción en `db.ts`.
3. Servicio `crear` con validación, búsqueda de productos y total.
4. Resolvers y query `mesas`.
5. Tests de CA-1 a CA-14, incluida atomicidad, SQLi y datos de prueba para los E2E.

## 8. Fuera de alcance

- Consultar un pedido (`pedido(id)`) y sus ítems (005).
- Cola y transiciones de estado (006).
- DataLoader (010).
- Precio histórico en el detalle (005).

## 9. Decisiones y preguntas resueltas

- `crearPedido` es público.
- Un producto o una mesa inexistente es `BAD_USER_INPUT`, como pide el PDF, no `NOT_FOUND`.
- Los ítems repetidos se permiten y suman; no se agrupan silenciosamente.
- La mesa se guarda por `mesa_id`; la columna texto queda solo por compatibilidad transitoria.
- El total se calcula una vez y se persiste; no se recalcula al leer.
- `Mutation.sembrar` se implementa acá y no en 019: 004 es la primera spec que tiene mesas y
  pedidos, y así los tests de integración de las specs siguientes pueden partir de datos conocidos.
  001 solo deja el gancho.
- CA-4: `"2"`, `1.5`, `null` o ausente los rechaza la validación de tipos de GraphQL (`Int!`)
  antes de Zod; `0`, `-1` y `21` los rechaza Zod. En todos los casos el código es
  `BAD_USER_INPUT`.
