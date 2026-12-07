# Especificación: 014 — Costo por operación y paginación (falla 28)

**Rama**: `feature/014-costo-paginacion`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 28 — Consultas costosas
**Depende de**: 002 (catálogo), 006 (pedidos), 007 (reseñas), 009 (usuarios)

## 1. Contexto

Listas enormes o muchos campos caros en una sola consulta agotan la base. Se agrega un límite de
costo por operación **y** paginación con `limit` máximo en todas las listas. El costo debe
considerar el `limit` solicitado, no solo la cantidad de campos.

## 2. Criterios de aceptación

### CA-1 — Costo máximo

- **Dado** una operación cuyo costo estimado supera 5000.
- **Cuando** se envía a `/graphql`.
- **Entonces** se rechaza con `TOO_MANY_REQUESTS` antes de tocar la base.

### CA-2 — Operación legítima

- **Dado** la consulta del menú, la del test de N+1 de 010 y la cola de la barra con `limit: 30`
  por estado.
- **Cuando** se ejecutan.
- **Entonces** su costo coincide con la tabla de la sección 5 (121, 1281 y 3962), está por debajo
  de 5000 y funcionan.

### CA-3 — Paginación por defecto

- **Dado** una lista sin `limit`.
- **Cuando** se consulta.
- **Entonces** devuelve como máximo 20 elementos.

### CA-4 — Límite máximo

- **Dado** una lista con `limit: 50`.
- **Cuando** se consulta.
- **Entonces** devuelve hasta 50.
- **Y** con `limit: 51` devuelve `BAD_USER_INPUT`.

### CA-5 — `limit` inválido

- **Dado** `limit` 0, negativo, decimal o texto.
- **Cuando** se consulta.
- **Entonces** devuelve `BAD_USER_INPUT`.

### CA-6 — `offset`

- **Dado** una lista con `limit: 10, offset: 10`.
- **Cuando** se consulta.
- **Entonces** devuelve la segunda página con orden determinista.
- **Y** un `offset` negativo devuelve `BAD_USER_INPUT`.

### CA-7 — El costo multiplica por `limit`

- **Dado** una misma consulta con `limit: 1` y con `limit: 50`.
- **Cuando** se estima el costo.
- **Entonces** el de 50 es mayor y puede superar el umbral antes que el de 1.

### CA-8 — Alias suman costo

- **Dado** una operación con varios alias de la misma lista.
- **Cuando** se estima el costo.
- **Entonces** cada alias suma.

### CA-9 — No rompe N+1

- **Dado** la consulta de 20 pedidos de 010.
- **Cuando** se ejecuta con el cálculo de costo.
- **Entonces** sigue haciendo el mismo número exacto de consultas SQL que fija 010 (4 con
  `executeOperation`, 5 por HTTP con sesión).

### CA-10 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-04.
- **Entonces** falla si no hay límite de costo o si alguna de las **listas paginadas** de la sección
  3 no tiene `limit` en el SDL.

### CA-11 — Listas anidadas multiplican

- **Dado** `pedidos(limit: 50) { items { producto { nombre } } }`.
- **Cuando** se estima el costo.
- **Entonces** el costo de `items` y sus hijos se multiplica por los 50 pedidos posibles, no se
  suma una sola vez.

### CA-12 — Paginación del catálogo después del filtro de precio

- **Dado** `productos(filtro: { precioMax: 5000 }, limit: 5)`.
- **Cuando** se consulta.
- **Entonces** devuelve exactamente 5 productos con `precio ≤ 5000` (si existen), porque el corte
  se aplica después de filtrar por precio (ver 002).

## 3. Contrato SDL

Las listas que pueden crecer con el uso se paginan:

```graphql
type Query {
  productos(filtro: FiltroProductos, limit: Int, offset: Int): [Producto!]!
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!
  resenas(limit: Int, offset: Int): [Resena!]!
  usuarios(limit: Int, offset: Int): [Usuario!]!
  reportePorOrigen(desde: String, hasta: String, mesaId: Int, limit: Int, offset: Int): [ReporteOrigen!]!
}

type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!
}
```

Listas **acotadas por el dominio**, sin `limit`, pero con un costo fijo en `calcularCosto`:

| Lista | Cota | Por qué |
|---|---|---|
| `mesas` | 12 filas sembradas, sin CRUD de mesas | No crece con el uso |
| `Pedido.items` | 20 ítems (004) | `crearPedido` rechaza más |
| `cantidadVendida` | 3 (una por `TipoProducto`) | Agrupa por enum |
| `ventasPorVariedad` | Productos de una variedad (≤ 6) | Filtrada por variedad |

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Costo > 5000 | `TOO_MANY_REQUESTS` | `La consulta es demasiado costosa.` |
| `limit` fuera de 1..50 | `BAD_USER_INPUT` | `El límite debe estar entre 1 y 50.` |
| `offset` negativo | `BAD_USER_INPUT` | `El desplazamiento no puede ser negativo.` |

## 5. Diseño

### Costo

- `src/graphql/seguridad.ts` con `calcularCosto(documento, esquema)`, recursivo:
  - `costo(campo) = 1 + multiplicador × Σ costo(hijos)`;
  - el `multiplicador` de una lista paginada es su `limit` (o 20 por defecto); el de una lista
    acotada es su cota de la tabla de la sección 3 (por ejemplo, 20 para `Pedido.items`); el de un
    campo no lista es 1;
  - así las listas anidadas **multiplican**: `pedidos(limit: 50) { items { producto { nombre } } }`
    cuesta `1 + 50 × (1 + 20 × (1 + 1 × 1))` = 2051 y se rechaza;
  - los alias se recorren y suman, y los fragmentos se expanden;
  - si el costo > `MAX_COSTO = 5000`, la regla reporta un error con
    `extensions.code = 'TOO_MANY_REQUESTS'`, que `formatError` conserva.
- Se ejecuta como regla de validación, antes de resolver.

**Por qué 5000 y no 1000.** Con este modelo, un pedido de la cola (`id estado creadoEn
mesa { numero } items { cantidad producto { nombre } }`) cuesta 66, por los 20 ítems posibles.
Las consultas legítimas quedan así:

| Consulta | Costo | ¿Pasa? |
|---|---|---|
| Menú: `productos { id nombre precio tipo variedad { nombre } }` (limit 20) | 1 + 20 × 6 = 121 | ✅ |
| N+1 de 010: `pedidos { id mesa { numero } items { cantidad producto { nombre } } }` (limit 20) | 1 + 20 × 64 = 1281 | ✅ |
| Barra (020): dos alias con `limit: 30` | 2 × (1 + 30 × 66) = 3962 | ✅ |
| Barra con `limit: 50` en ambos alias | 2 × (1 + 50 × 66) = 6602 | ❌ |
| Ciclo `pedidos(limit:50){ mesa { pedidos(limit:50){ items { producto { nombre } } } } }` | > 150 000 | ❌ |

Con 1000, la barra y el test de N+1 se rechazarían. 5000 deja pasar las pantallas reales y sigue
cortando las listas anidadas abusivas.

### Paginación

- `Paginacion { limit, offset }` con Zod: `limit` entero 1..50 (default 20), `offset` entero ≥ 0
  (default 0).
- Los servicios reciben `limit` y `offset` y arman `LIMIT $n OFFSET $m` parametrizado.
- **Excepción, el catálogo:** como `precioMax` se filtra en JavaScript sobre el precio de
  `calcularPrecio()` (002), `catalogo.listar` aplica `offset`/`limit` con `slice` después de ese
  filtro. El catálogo es chico, así que no hace falta paginar en SQL.
- `Mesa.pedidos` aplica `limit`/`offset` por mesa dentro del loader `pedidosPorMesa` (010), con
  la clave `{ mesaId, estado, limit, offset }`. Se amplía el `cacheKeyFn` de 010 a
  `JSON.stringify([mesaId, estado ?? null, limit, offset])` y la función de lote agrupa por
  `(estado, limit, offset)`. La paginación es **por mesa**, con
  `ROW_NUMBER() OVER (PARTITION BY mesa_id ORDER BY creado_en, id)` filtrado entre `offset + 1` y
  `offset + limit`, nunca con un `LIMIT` global sobre el lote.
- El orden siempre incluye un desempate por `id` para que las páginas sean estables.

### Riesgos de seguridad

- Calcular el costo solo por nodos y no por `limit` deja pasar listas enormes.
- Un `limit` máximo evita que el cliente pida 1 000 000.
- El costo no debe ejecutar resolvers ni consultas.
- La paginación no debe romper la autorización por campo.

## 6. Autorización

No cambia. Cada lista conserva su control de rol.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar `limit`/`offset` a las listas.
2. Implementar `calcularCosto` multiplicativo y el umbral 5000.
3. Aplicar paginación en los servicios.
4. Tests de CA-1 a CA-12.

## 8. Fuera de alcance

- Paginación por cursor.
- Costo persistido o cuotas por usuario.
- Optimización de consultas SQL.

## 9. Decisiones y preguntas resueltas

- Default 20, máximo 50.
- Costo máximo 5000 por operación (ver la tabla de la sección 5).
- La barra pide `limit: 30` por estado.
- El costo se calcula antes de ejecutar, usa el `limit` real y multiplica en las listas anidadas.
- `reportePorOrigen` conserva el `mesaId` de 009.
- `mesas`, `Pedido.items`, `cantidadVendida` y `ventasPorVariedad` no se paginan porque están
  acotadas por el dominio; `Mesa.pedidos` sí, porque crece con el uso y es el vector de la falla
  28 a través de la relación cíclica.
- Con `limit` por defecto 20, `pedidos` sin argumentos devuelve como máximo 20 (ver 006).
