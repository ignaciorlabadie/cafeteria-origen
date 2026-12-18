# Plan de implementación: 003 · Precio y origen del producto

**Rama**: `feature/003-precio-dominio` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Agregar a `src/graphql/resolvers/Producto.ts` los campos `precio` (vía `calcularPrecio()`) y
`variedad`, y un control nuevo en `scripts/check-security.ts` que impide calcular precios dentro de
`src/graphql/`.

## Contexto técnico

- Sin dependencias ni cambios de base.
- Testing: resolvers con el arnés y el checklist de seguridad.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| IV · Dominio | el precio sale solo de `calcularPrecio()`; un control lo vigila (CA-6) |
| II · TDD | CA-1 a CA-8 con su test |
| V · Tipado | `ProductoResolvers` generado; `Record<Variedad, string>` para las notas |

## Estructura

```text
scripts/check-security.ts            # CAMBIA: control DOM-01
src/graphql/resolvers/Producto.ts    # CAMBIA: precio y variedad
tests/graphql/precio.test.ts         # NUEVO: CA-1 a CA-5, CA-7, CA-8
```

## Decisiones

**D1 · Precio.** `precio: (fila) => Math.round(calcularPrecio(fila))`. Se recalcula en el campo (no
se usa el `precio` que ya trae `ProductoConPrecio`) para que cualquier origen del `Producto`
(catálogo, ítem de pedido en la 004, loader en la 010) pase por la regla.

**D2 · Variedad.** `variedad: (fila) => fila.variedad ? { nombre: fila.variedad, descripcion:
NOTAS_ORIGEN[fila.variedad] ?? '' } : null`. Sin mapper: el tipo generado `Variedad` ya es un objeto
plano.

**D3 · Control DOM-01** en `scripts/check-security.ts`:

```ts
{
  id: 'DOM-01',
  categoria: 'Dominio',
  titulo: 'El precio se calcula solo con calcularPrecio()',
  detalle: 'Los resolvers no hacen cuentas con precio_base ni precio_por_gramo.',
  tipo: 'ausente',
  archivos: ['src/graphql'],
  patron: /precio_base|precio_por_gramo/,
  critico: true,
}
```

El contador del checklist pasa de 37 a 38 controles.

## Riesgos

- **D1 y la 004**: los ítems del pedido guardan `precio_unitario` al momento de la venta. Ese valor
  histórico **no** es el `Producto.precio` actual; la 004 lo expone como `ItemPedido.subtotal`.

## Verificación

`npm test`, `npm run check:security` (38/38). A mano: `query P { producto(id: "…") { nombre precio
variedad { nombre descripcion } } }`.
