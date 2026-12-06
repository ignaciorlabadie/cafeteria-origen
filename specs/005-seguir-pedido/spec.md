# Especificación: 005 — Seguir un pedido

**Rama**: `feature/005-seguir-pedido`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 5 — Seguir un pedido
**Depende de**: 004 (creación y modelo de pedidos)

## 1. Contexto

Un cliente que hizo un pedido necesita ver su estado sin registrarse: **conocer el id alcanza**.
`pedido(id)` devuelve estado, ítems, total y mesa. El precio de cada ítem es el **histórico**
guardado en `pedido_items.precio_unitario` al crear el pedido, no el precio actual del catálogo.

Esta spec agrega `Pedido.items` e `ItemPedido` al SDL. `Mesa.pedidos` y la cola de la barra se
agregan en 006.

## 2. Criterios de aceptación

### CA-1 — Consulta pública

- **Dado** un pedido creado y una petición sin cookie.
- **Cuando** se consulta `pedido(id: "31")`.
- **Entonces** devuelve `estado`, `items`, `total`, `mesa` y `creadoEn`, sin exigir sesión.

### CA-2 — Pedido inexistente

- **Dado** un id que no existe.
- **Cuando** se consulta `pedido(id: "999999")`.
- **Entonces** devuelve `NOT_FOUND` con el mensaje `El pedido solicitado no existe.`

### CA-3 — Id inválido

- **Dado** un id no numérico (`"abc"`), negativo (`"-1"`) o decimal (`"1.5"`).
- **Cuando** se consulta `pedido`.
- **Entonces** devuelve `BAD_USER_INPUT` y no toca la base.

### CA-4 — Ítems con producto y subtotal

- **Dado** un pedido con dos renglones.
- **Cuando** se piden `items { producto { nombre } cantidad subtotal }`.
- **Entonces** cada ítem trae el producto, la cantidad y `subtotal = precio_unitario × cantidad`.

### CA-5 — Precio histórico

- **Dado** un pedido creado y un cambio posterior en `precio_base` del producto.
- **Cuando** se vuelve a consultar el pedido.
- **Entonces** `subtotal` y `total` conservan los precios del momento de la creación.
- **Y** `Producto.precio` devuelve el precio nuevo.

### CA-6 — Mesa opcional

- **Dado** un pedido creado sin `mesaId`.
- **Cuando** se consulta.
- **Entonces** `mesa` es `null` y el pedido sigue siendo consultable.

### CA-7 — Fecha ISO

- **Dado** un pedido existente.
- **Cuando** se consulta `creadoEn`.
- **Entonces** es un string en formato ISO 8601 válido (`new Date(...)` parseable).

### CA-8 — Datos almacenados sin ejecución

- **Dado** un pedido y un producto con texto que parece HTML o JavaScript.
- **Cuando** se consulta el pedido.
- **Entonces** el texto se devuelve tal cual, como dato; la API no lo interpreta ni lo ejecuta.
- **Y** un payload SQLi no altera la consulta.

## 3. Contrato SDL

```graphql
type ItemPedido {
  producto: Producto!
  cantidad: Int!
  subtotal: Int!
}

type Pedido {
  id: ID!
  mesa: Mesa
  estado: EstadoPedido!
  items: [ItemPedido!]!
  total: Int!
  creadoEn: String!
}

type Query {
  pedido(id: ID!): Pedido
}
```

`Pedido` ya existe desde 004; esta spec le agrega `items` y el campo `ItemPedido.*`.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Pedido inexistente | `NOT_FOUND` | `El pedido solicitado no existe.` |
| Id no entero positivo | `BAD_USER_INPUT` | `El id del pedido no es válido.` |
| Payload SQLi en el id | — | Sin efecto |

## 5. Diseño

### Resolvers

- `Query.pedido`: valida el id con Zod (`z.coerce.number().int().positive()`), llama a
  `pedidos.obtenerConItems` y lanza `ErrorNoEncontrado` si no hay fila.
- `Pedido.items`: usa el loader `itemsPorPedido` (se implementa en 010; hasta entonces el
  servicio ya devuelve los ítems).
- `ItemPedido.producto`: loader `productoPorId`, nunca una consulta por ítem.
- `ItemPedido.subtotal`: `padre.precio_unitario * padre.cantidad`; es el único cálculo permitido
  en un resolver de lectura y usa el precio guardado.
- `Pedido.creadoEn`: `new Date(padre.creado_en).toISOString()`.

### Servicios

- `pedidos.obtenerConItems(id)` ya existe; se ajusta para devolver `precio_unitario` y
  `producto_id` en cada ítem y para no calcular precios actuales.
- No se recalcula el total al leer: se devuelve la columna `pedidos.total`.
- La consulta de ítems se mantiene parametrizada (`WHERE pi.pedido_id = $1`).

### Validación con Zod

```ts
const idSchema = z.coerce.number().int().positive();
```

Un id inválido se convierte en `BAD_USER_INPUT` antes de consultar.

### Riesgos de seguridad

- No exponer información de otros pedidos más allá de lo que el id permite: el contrato es
  público por diseño.
- **Enumeración de ids:** los ids son enteros secuenciales, así que cualquiera puede recorrer
  `pedido(id: 1..N)` y ver estado, ítems y total de todos los pedidos. El PDF lo acepta ("conocer
  el id alcanza") y el pedido no expone datos personales. Se documenta en
  `SEGURIDAD-GRAPHQL.md` y se anota como mejora para un proyecto real: ids no adivinables (UUID) o
  un código de seguimiento.
- `z.coerce.number()` acepta `"1e3"` como 1000: el id se valida antes con `/^[1-9]\d*$/` para
  aceptar solo enteros positivos en decimal.
- No usar el id en SQL concatenado.
- No confundir `Producto.precio` (actual) con `ItemPedido.subtotal` (histórico).
- Si un producto fue eliminado, el ítem histórico no debe romper la consulta: se documenta en 009
  que el borrado es lógico (`activo = false`), nunca físico.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `pedido(id)` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `Pedido.items`, `Pedido.total`, `Pedido.estado`, `Pedido.mesa` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `Mesa.pedidos` | ❌ | ❌ | ✅ | ✅ | ✅ |

`Mesa.pedidos` se controla en 006 y 016; `Pedido.mesa` es público y solo expone la mesa del
pedido consultado.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar `ItemPedido` y `Pedido.items` al SDL.
2. Ajustar `obtenerConItems` para devolver el precio histórico.
3. Implementar `pedido(id)` con `NOT_FOUND` y validación de id.
4. Tests de CA-1 a CA-8.

## 8. Fuera de alcance

- Listar pedidos o filtrarlos por mesa/estado (006).
- Cambiar estado (006).
- DataLoader y conteo de consultas (010).
- La pantalla de seguimiento del front (019).

## 9. Decisiones y preguntas resueltas

- `pedido(id)` inexistente devuelve `NOT_FOUND`, como pide la tabla de errores del PDF. Esto es
  deliberadamente distinto de `producto(id)`, que devuelve `null` porque la funcionalidad 2 lo dice
  de forma explícita; la tabla genérica se interpreta a favor de la regla específica.
- El subtotal usa el precio guardado, no `calcularPrecio()` actual.
- El borrado de productos pasa a ser lógico para no romper pedidos históricos.
