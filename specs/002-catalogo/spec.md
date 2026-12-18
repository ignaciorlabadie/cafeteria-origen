# Especificación: 002 · Catálogo por GraphQL

**Rama**: `feature/002-catalogo`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: A

**Depende de**: 001 (mergeada). **La completa**: 003 (campo `precio` y `Variedad`).

**Entrada**: el menú del sitio y el panel consultan el catálogo por GraphQL: lista con filtros por
tipo, origen, texto y precio máximo, y detalle de un producto por id.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El cliente ve el menú filtrado (Prioridad: P1)

Como cliente en la mesa, quiero ver los productos activos y filtrarlos por tipo, origen, texto y
precio máximo, para elegir rápido qué pedir.

**Prueba independiente**: `query Menu { productos { id nombre tipo } }` sin sesión devuelve los 20
productos del catálogo inicial.

**Criterios de aceptación**:

- **CA-1**: **Dado** el catálogo inicial, **cuando** un anónimo consulta `productos` sin filtro,
  **entonces** recibe los 20 productos activos (9 expresos, 9 filtrados y 2 de pastelería).
- **CA-2**: **Dado** el catálogo inicial, **cuando** se filtra por `{ tipo: EXPRESO }`, **entonces**
  recibe 9 productos y todos tienen `tipo: EXPRESO`. Con `PASTELERIA` recibe 2.
- **CA-3**: **Dado** el catálogo inicial, **cuando** se filtra por `{ origen: "Colombia" }`,
  **entonces** recibe 6 productos (3 expresos y 3 filtrados) y ninguno de otro origen.
- **CA-4**: **Dado** un origen que no existe (`"Marte"`), **cuando** se filtra por él, **entonces**
  la lista es vacía, sin error.
- **CA-5**: **Dado** el catálogo inicial, **cuando** se filtra por `{ texto: "selva" }`, **entonces**
  recibe solo la «Porción de torta selva negra». La búsqueda no distingue mayúsculas y busca en el
  nombre y la descripción.
- **CA-6**: **Dado** un texto con caracteres especiales de SQL (`"%' OR 1=1 --"`, `"_"`, `"%"`),
  **cuando** se filtra por él, **entonces** se busca literalmente: la lista es vacía y no hay error
  (falla 1 del TP4, SQL parametrizado).
- **CA-7**: **Dado** el catálogo inicial, **cuando** se filtra por `{ precioMax: 3000 }`, **entonces**
  recibe solo el «Muffin de chocolate» (2500); la torta (4200) y el café más barato (Filtrado
  Pocillo Brasil, 4040) no entran. El precio se compara con el que devuelve `calcularPrecio()`. Con
  `{ precioMax: 2500 }` el Muffin entra (el límite es inclusivo).
- **CA-8**: **Dado** varios filtros a la vez (`{ tipo: FILTRADO, origen: "Etiopía" }`), **cuando** se
  consulta, **entonces** se aplican todos (3 productos).
- **CA-9**: **Dado** un producto desactivado desde el panel, **cuando** se consulta `productos`,
  **entonces** no aparece.

### Historia 2 · Detalle de un producto (Prioridad: P1)

**Criterios de aceptación**:

- **CA-10**: **Dado** un producto existente, **cuando** se consulta `producto(id)`, **entonces**
  devuelve `id`, `nombre`, `tipo`, `tamanio` y `gramosCafe` con los datos de la base.
- **CA-11**: **Dado** un id que no existe (`"99999"`) o que no es un entero positivo (`"abc"`,
  `"-1"`), **cuando** se consulta `producto(id)`, **entonces** devuelve `null`, sin error.
- **CA-12**: **Dado** un producto desactivado, **cuando** se consulta `producto(id)`, **entonces**
  devuelve `null`.
- **CA-13**: **Dado** un producto de pastelería, **cuando** se consultan `tamanio` y `gramosCafe`,
  **entonces** ambos son `null`.

### Historia 3 · Entrada inválida (Prioridad: P2)

**Criterios de aceptación**:

- **CA-14**: **Dado** un filtro con `texto` de más de 100 caracteres, **cuando** se consulta,
  **entonces** responde `BAD_USER_INPUT` con el mensaje «El texto de búsqueda admite hasta 100
  caracteres.».
- **CA-15**: **Dado** un filtro con `precioMax` negativo, **cuando** se consulta, **entonces** responde
  `BAD_USER_INPUT` con «El precio máximo no puede ser negativo.».
- **CA-16**: **Dado** la operación `productos`, **cuando** se la invoca, **entonces** ya no responde
  `NOT_IMPLEMENTED` (se quitó de `pendientes.ts`); lo mismo para `producto`.

### Casos borde

- `texto` vacío o solo espacios → se ignora (equivale a sin filtro de texto).
- `origen` con otra capitalización (`"colombia"`) → lista vacía: el origen se compara exacto contra
  la lista blanca `Brasil`, `Colombia`, `Etiopía`.
- `filtro: null` → igual que sin filtro.

## Requisitos *(obligatorio)*

- **FR-001**: `productos` MUST devolver solo productos activos, en el orden del catálogo (tipo,
  origen, id).
- **FR-002**: Todos los filtros MUST viajar como parámetros `$n` de SQL; nunca se concatenan.
- **FR-003**: `origen` MUST validarse contra la lista blanca de variedades; un valor desconocido
  devuelve lista vacía.
- **FR-004**: `precioMax` MUST compararse contra el resultado de `calcularPrecio()`.
- **FR-005**: `producto(id)` MUST devolver `null` si el id no es válido, no existe o el producto está
  inactivo.
- **FR-006**: El enum `TipoProducto` MUST mapearse a la columna `tipo`: `EXPRESO` ↔ `espresso`,
  `FILTRADO` ↔ `filtrado`, `PASTELERIA` ↔ `pasteleria`.
- **FR-007**: Los argumentos MUST validarse con Zod; un error de validación se responde
  `BAD_USER_INPUT` con un mensaje fijo en castellano que no repite la entrada.
- **FR-008**: Las operaciones son públicas (no exigen sesión).

## Contrato (fragmento del SDL, sin cambios)

```graphql
enum TipoProducto { EXPRESO FILTRADO PASTELERIA }

type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad      # spec 003
  precio: Int!            # spec 003
}

input FiltroProductos { tipo: TipoProducto  origen: String  texto: String  precioMax: Int }

type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  producto(id: ID!): Producto
}
```

> `limit` en `productos` lo agrega la spec 014 (falla 28).

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| `texto` de más de 100 caracteres | `BAD_USER_INPUT` | «El texto de búsqueda admite hasta 100 caracteres.» | CA-14 |
| `precioMax` negativo | `BAD_USER_INPUT` | «El precio máximo no puede ser negativo.» | CA-15 |
| `tipo` fuera del enum | `BAD_USER_INPUT` (coerción de GraphQL) | Mensaje de Apollo (lo normaliza la spec 017) | — |
| Producto inexistente o inválido | — (devuelve `null`) | — | CA-11 |

## Riesgos de seguridad

- **Falla 1 (SQL injection)**: el filtro de texto es el vector clásico. Mitigación: `ILIKE $n` con
  los comodines escapados (`%`, `_`, `\`) y `ESCAPE '\'`, como ya hace `catalogo.service.listar`
  (CA-6).
- **Fallas 5–7 (XSS reflejado)**: los mensajes de error son fijos y no incluyen el texto buscado.
- **Falla 28 (costo)**: hoy la lista tiene como máximo 20 productos; el `limit` llega con la 014.

## Criterios de éxito

- **SC-001**: Los 9 tests funcionales de `tests/productos.test.ts` del TP4 tienen su equivalente
  GraphQL en verde (ver tabla en `plan.md`).
- **SC-002**: Cada CA-1 a CA-16 tiene un test cuyo nombre empieza con su identificador.

## Supuestos

- «Origen» del enunciado es la columna `variedad` (Brasil, Colombia, Etiopía).
- La desactivación de productos sigue haciéndose por REST hasta la spec 021 (panel); el test de CA-9
  y CA-12 desactiva con `UPDATE` directo a la base.
- Fuera de alcance: `precio` y `variedad` (003), alta/edición de productos (no está en el SDL).
