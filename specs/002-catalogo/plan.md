# Plan de implementación: 002 · Catálogo por GraphQL

**Rama**: `feature/002-catalogo` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Implementar `productos(filtro)` y `producto(id)` como resolvers delgados sobre
`src/services/catalogo.service.ts`, que ya tiene la consulta parametrizada. Se agrega al servicio el
filtro `precioMax` y la exclusión de inactivos en `obtener`. Los campos `precio` y `variedad` los
resuelve la spec 003.

## Contexto técnico

- **Dependencias**: las de la 001 más `zod` (ya instalada). Sin dependencias nuevas.
- **Almacenamiento**: tabla `productos` sin cambios.
- **Testing**: resolvers con el arnés (`tests/graphql/arnes.ts`) y un test de servicio.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| I · Spec primero | CA-1 a CA-16, aprobada en PR antes del rojo |
| II · TDD | un test `CA-n` por criterio; commits spec → rojo → verde |
| III · Seguridad | SQL parametrizado con comodines escapados (CA-6); mensajes fijos |
| IV · Dominio | el resolver valida con Zod y llama a `catalogo.service`; el precio sale de `calcularPrecio()` |
| V · Tipado | `QueryResolvers` y `ProductoResolvers` generados; mapper `Producto` → `ProductoConPrecio` |
| VI · Pirámide | resolvers (arnés) + unitario del esquema Zod |

## Estructura

```text
codegen.ts                          # CAMBIA: mapper Producto → '../../tipos#ProductoConPrecio'
src/
├── services/catalogo.service.ts    # CAMBIA: listar() acepta precioMax; obtener() ignora inactivos
└── graphql/
    ├── validacion.ts               # NUEVO: validar(esquemaZod, datos) → BAD_USER_INPUT
    └── resolvers/
        ├── Query.ts                # CAMBIA: productos, producto
        ├── Producto.ts             # NUEVO: tipo, tamanio, gramosCafe (id → String)
        ├── pendientes.ts           # CAMBIA: se quitan productos y producto
        └── index.ts                # CAMBIA: registra Producto
tests/graphql/catalogo.test.ts      # NUEVO: CA-1 a CA-16
```

## Decisiones

**D1 · Mapper.** `Producto` se mapea a `ProductoConPrecio` (fila de la base + `precio`). Así los
resolvers de campo reciben la fila y no hay una consulta por campo.

**D2 · Validación compartida.** `src/graphql/validacion.ts` exporta
`validar<T>(esquema: ZodType<T>, datos: unknown): T`, que ante un error lanza
`entradaInvalida(mensaje)` con el **primer mensaje definido en el esquema** (nunca el de Zod por
defecto, que puede repetir la entrada). La reutilizan todas las specs siguientes.

```ts
const filtroSchema = z.object({
  tipo: z.enum(['EXPRESO', 'FILTRADO', 'PASTELERIA']).nullish(),
  origen: z.string().nullish(),
  texto: z.string().max(100, 'El texto de búsqueda admite hasta 100 caracteres.').nullish(),
  precioMax: z.number().int().min(0, 'El precio máximo no puede ser negativo.').nullish(),
}).nullish();
```

**D3 · Mapeo del tipo.** `TIPO_INTERNO: Record<TipoProducto, TipoInterno>` en `Producto.ts` (para
filtrar) y su inverso para el campo `tipo`. Se usa `Record` para que TypeScript avise si falta uno.

**D4 · `precioMax`.** Se aplica en el servicio después de calcular el precio con `calcularPrecio()`
(el precio no está guardado en la base, se deriva). Con 20 productos el costo es despreciable.

**D5 · `producto(id)`.** El resolver pasa el id al servicio; `obtener` ya devuelve `null` para ids
no enteros o ≤ 0. Se agrega `AND activo = true` a la consulta (CA-12). El panel de administración
REST no usa `obtener`, así que no cambia su comportamiento.

**D6 · Texto vacío.** Se recorta; si queda vacío no se envía `q` al servicio.

## Equivalencia con los tests del TP4 (`tests/productos.test.ts`)

| Test TP4 | Test nuevo |
|---|---|
| catálogo completo / tres orígenes y pastelería | CA-1 |
| `tipo=espresso` → 9 / `tipo=pasteleria` → 2 | CA-2 |
| `variedad=Colombia` | CA-3 |
| precio = café + base / precios del parcial | spec 003 |
| `/:id` devuelve un producto / inexistente → 404 | CA-10 / CA-11 |

## Riesgos

- Cambiar `obtener()` podría afectar otras rutas REST. Mitigación: `grep` de usos antes de cambiar
  (hoy solo `productos.routes.ts`, cuyo test de 404 sigue valiendo).

## Verificación

`npm run codegen`, `npm run typecheck`, `npm test`, `npm run test:seguridad`, `npm run check:security`.
A mano: `curl` a `/graphql` con `query Menu($f: FiltroProductos) { productos(filtro: $f) { nombre } }`.
