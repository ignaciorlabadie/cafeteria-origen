# Especificación: 002 — Catálogo con filtros

**Rama**: `feature/002-catalogo`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 2 — Catálogo con filtros
**Depende de**: 001 (endpoint, contexto, errores)

## 1. Contexto

El menú del sitio tiene que poder pedir solo los campos que necesita y filtrar por tipo, origen,
texto y precio máximo en una sola operación. Los filtros actuales del REST (`tipo`, `variedad`,
`q`) se conservan en el servicio, pero GraphQL usa los nombres del contrato: `origen`, `texto` y
`precioMax`.

Las consultas SQL siguen siendo parametrizadas (falla 2 del TP4). El precio final no se
recalcula en el resolver: el servicio devuelve `precio` usando `calcularPrecio()`.

## 2. Criterios de aceptación

### CA-1 — Catálogo completo

- **Dado** la base sembrada con los 20 productos del TP4.
- **Cuando** se consulta `productos` sin filtro.
- **Entonces** devuelve los 20 productos activos (9 expresos, 9 filtrados y 2 de pastelería), cada
  uno con `id`, `tipo`, `nombre`, `precio` y `variedad` cuando corresponde.
- **Y** el resolver mapea el tipo de la base (`espresso`, `filtrado`, `pasteleria`) al enum
  `TipoProducto` (`EXPRESO`, `FILTRADO`, `PASTELERIA`).

### CA-2 — Filtro por tipo

- **Dado** el catálogo sembrado.
- **Cuando** se consulta `productos(filtro: { tipo: EXPRESO })`.
- **Entonces** devuelve los 9 espressos.
- **Y** con `PASTELERIA` devuelve los 2 productos de pastelería.
- **Y** un `tipo` fuera del enum es rechazado por GraphQL con `BAD_USER_INPUT`.

### CA-3 — Filtro por origen

- **Dado** el catálogo sembrado.
- **Cuando** se filtra `origen: "Colombia"`.
- **Entonces** devuelve solo cafés de Colombia (espresso y filtrado).
- **Y** un origen desconocido devuelve una lista vacía.
- **Y** los productos de pastelería, que no tienen variedad, no aparecen.

### CA-4 — Filtro por texto

- **Dado** el catálogo sembrado.
- **Cuando** se filtra `texto: "muffin"`.
- **Entonces** devuelve el muffin, comparando sin distinguir mayúsculas contra `nombre` y
  `descripcion`.
- **Y** los caracteres `%` y `_` se tratan como literales, no como comodines.
- **Y** el texto se recorta antes de buscar.

### CA-5 — Filtro por precio máximo

- **Dado** el catálogo sembrado.
- **Cuando** se filtra `precioMax: 5000`.
- **Entonces** devuelve solo productos cuyo `precio` calculado es menor o igual a 5000.
- **Y** `precioMax` negativo devuelve `BAD_USER_INPUT`.

### CA-6 — Filtros combinados

- **Dado** el catálogo sembrado.
- **Cuando** se combinan `tipo`, `origen`, `texto` y `precioMax`.
- **Entonces** se aplican todos con AND y el resultado es el esperado.

### CA-7 — Producto por id

- **Dado** un id existente.
- **Cuando** se consulta `producto(id: "5")`.
- **Entonces** devuelve el espresso mediano de Colombia.
- **Y** un id inexistente o no numérico devuelve `null`, no un error.

### CA-8 — Inyección SQL

- **Dado** un `texto` u `origen` con payload de inyección (`' OR 1=1 --`, `UNION SELECT ...`).
- **Cuando** se ejecuta la consulta.
- **Entonces** no se altera la cantidad de filas ni se leen otras tablas.

### CA-9 — Solo activos y orden determinista

- **Dado** un producto con `activo = false`.
- **Cuando** se consulta el catálogo.
- **Entonces** no aparece.
- **Y** el orden es estable: tipo, variedad y id.

### CA-10 — Variedad

- **Dado** un café de Colombia.
- **Cuando** se pide `variedad { nombre descripcion }`.
- **Entonces** `nombre` es `"Colombia"` y `descripcion` es la nota de origen del catálogo.
- **Y** en pastelería `variedad` es `null`.

## 3. Contrato SDL

```graphql
enum TipoProducto {
  EXPRESO
  FILTRADO
  PASTELERIA
}

type Variedad {
  nombre: String!
  descripcion: String!
}

type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad
  precio: Int!
}

input FiltroProductos {
  tipo: TipoProducto
  origen: String
  texto: String
  precioMax: Int
}

type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  producto(id: ID!): Producto
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| `tipo` fuera del enum | `BAD_USER_INPUT` | Error de validación de GraphQL |
| `precioMax` negativo | `BAD_USER_INPUT` | `El precio máximo no puede ser negativo.` |
| `origen` desconocido | — | Lista vacía |
| `producto(id)` inexistente o inválido | — | `null` |
| Payload SQLi | — | Sin efecto; la consulta sigue parametrizada |

## 5. Diseño

### Resolvers

- `Query.productos`: valida el filtro con Zod, llama a `catalogo.listar` y mapea filas a
  `Producto`.
- `Query.producto`: delega en `catalogo.obtener`; si el id no es entero positivo, devuelve `null`.
- `Producto.variedad`: resuelve desde la fila (`variedad` + `NOTAS_ORIGEN`); `null` en pastelería.
- `Producto.precio`: usa el `precio` que ya calculó el servicio.

### Servicios

- Extender `FiltrosCatalogo` con `origen`, `texto` y `precioMax`, manteniendo `variedad` y `q`
  como alias para no romper el REST transitorio.
- SQL parametrizado para tipo, origen y texto; `precioMax` se filtra en JavaScript después de
  calcular el precio, sin duplicar la fórmula `gramos × precioPorGramo + precioBase`.
- Como `precioMax` se filtra en JavaScript, la paginación que agrega 014 (`limit`/`offset`) se
  aplica **en el servicio, después de filtrar por precio**, y no con `LIMIT/OFFSET` en el SQL del
  catálogo. Si no, las páginas saldrían incompletas. El catálogo es chico (decenas de filas), así
  que el costo es aceptable; se documenta en 014.
- Escapar `%`, `_` y `\` en el patrón de texto.

### Validación con Zod

```ts
const filtroSchema = z.object({
  tipo: z.enum(['EXPRESO', 'FILTRADO', 'PASTELERIA']).optional(),
  origen: z.string().trim().min(1).max(40).optional(),
  texto: z.string().trim().max(100).optional(),
  precioMax: z.number().int().min(0).optional(),
});
```

El error de Zod se convierte en `BAD_USER_INPUT`.

### Riesgos de seguridad

- Falla 2 del TP4: ningún filtro se concatena en SQL.
- El texto del filtro no se refleja en mensajes de error sin escapar.
- `precioMax` no puede usarse para forzar un precio: solo filtra el precio calculado.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `productos` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `producto` | ✅ | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Extender el servicio de catálogo con los filtros del contrato.
2. Agregar el SDL y los resolvers de producto.
3. Migrar los tests funcionales del catálogo a GraphQL.
4. Cubrir SQLi, límites de filtros y orden.

## 8. Fuera de alcance

- Paginación (`limit`/`offset`), que se agrega en 014.
- Precio como verificación de dominio (003).
- Administración del catálogo (009).
- Front del menú (019).

## 9. Decisiones y preguntas resueltas

- Un `origen` desconocido devuelve lista vacía, igual que el REST actual; no es un error de
  entrada porque el contrato lo define como `String`, no como enum.
- `producto(id)` inexistente devuelve `null` porque la funcionalidad 2 del PDF lo pide
  explícitamente. La tabla genérica de errores menciona `NOT_FOUND` para “el producto o el pedido
  pedido por id”; prevalece la regla específica de la funcionalidad para producto, y `pedido(id)`
  sí devuelve `NOT_FOUND` (005).
- `precioMax` se evalúa sobre el precio calculado, no sobre columnas sueltas.
