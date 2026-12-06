# Especificación: 003 — Precio del dominio

**Rama**: `feature/003-precio-dominio`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 3 — Precio del dominio
**Depende de**: 002 (Producto y precio en el catálogo)

## 1. Contexto

El precio de un producto es una regla de negocio, no un campo que el front o el resolver puedan
inventar. Esta spec fija el contrato: todo `Producto.precio` sale de `calcularPrecio()`, que a su
vez usa `gramos × precioPorGramo + precioBase`.

El total de un pedido y el subtotal de sus ítems se cubren en 004 y 005. Acá se verifica el
precio unitario del catálogo.

## 2. Criterios de aceptación

### CA-1 — Precio de referencia

- **Dado** el catálogo sembrado.
- **Cuando** se consulta el espresso mediano de Colombia.
- **Entonces** `precio` es exactamente `7360`.

### CA-2 — Pastelería

- **Dado** el catálogo sembrado.
- **Cuando** se consultan el muffin y la torta selva negra.
- **Entonces** el muffin vale `2500` y la torta `4200`.

### CA-3 — Todo el catálogo

- **Dado** los 20 productos activos del catálogo sembrado.
- **Cuando** se comparan los `precio` devueltos por `productos` con `calcularPrecio()` aplicado a
  cada fila de la base.
- **Entonces** coinciden en los 20 casos (expresos, cafés de tipo `FILTRADO` y pastelería).

### CA-4 — Sin recálculo en el resolver

- **Dado** el resolver de `Producto.precio`.
- **Cuando** se ejecuta una consulta de catálogo.
- **Entonces** el precio proviene del servicio (`producto.precio`) y el resolver no hace
  aritmética de precios.
- **Y** `calcularPrecio()` se invoca una vez por producto en el servicio.

### CA-5 — La entrada no fija precios

- **Dado** los inputs del catálogo.
- **Cuando** un cliente intenta enviar `precio` en `FiltroProductos` o en la consulta.
- **Entonces** el campo no existe y GraphQL lo rechaza con `BAD_USER_INPUT`.

### CA-6 — El precio sigue a la base

- **Dado** un producto cuyo `precio_base` o `precio_por_gramo` cambia en la base.
- **Cuando** se vuelve a consultar.
- **Entonces** el precio refleja el nuevo valor sin cambiar código ni reiniciar el servidor.

## 3. Contrato SDL

No agrega campos. `Producto.precio: Int!` ya existe desde 002 y se mantiene como el precio final
en pesos.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Intento de enviar `precio` como argumento o input | `BAD_USER_INPUT` | Error de validación de GraphQL |
| Producto con datos de precio inválidos en la base | `INTERNAL_SERVER_ERROR` | `Error interno del servidor.` (no se expone el dato) |

## 5. Diseño

### Resolvers

- `Producto.precio` devuelve `padre.precio`; no multiplica ni suma.
- Si en el futuro el tipo `Producto` se arma desde otra fuente, el campo sigue leyendo el precio
  ya calculado por el servicio.

### Servicios

- `calcularPrecio()` es la única función que aplica la fórmula.
- `catalogo.listar` y `catalogo.obtener` calculan el precio antes de devolver la fila.
- Un cambio de precio en la base se refleja en la siguiente consulta.

### Validación con Zod

- No se acepta `precio` en `FiltroProductos`.
- Los precios de entrada del panel (`precioBase`, `precioPorGramo`) se validan recién en 009.

### Riesgos de seguridad

- Evitar que un cliente pueda enviar un precio y que el servidor lo use.
- No cachear precios entre requests: el DataLoader de 010 cachea por request, no entre requests.
- Los precios son enteros en pesos; no se usan flotantes.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `Producto.precio` | ✅ | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Test de referencia `7360`, pastelería y los 20 productos.
2. Test de que el resolver no recalcula.
3. Test de que la base manda y de que `precio` no es un input.

## 8. Fuera de alcance

- Subtotal de ítems y total de pedido (004 y 005).
- Precio en el front (019).
- Descuentos, impuestos o promociones.

## 9. Decisiones y preguntas resueltas

- El precio se expone en pesos enteros.
- El precio histórico de un pedido no se recalcula: se guarda `precio_unitario` al crear el
  pedido y se usa para el subtotal (005).
- `Producto.precio` es el precio actual del menú, aunque un pedido viejo tenga otro.
