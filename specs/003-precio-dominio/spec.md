# Especificación: 003 · Precio y origen del producto

**Rama**: `feature/003-precio-dominio`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: A

**Depende de**: 002 (resolver `Producto` y mapper a `ProductoConPrecio`).

**Entrada**: el precio que ve el cliente sale siempre de la regla de negocio del parcial
(`calcularPrecio()`), nunca de un valor guardado ni calculado en el front o en el resolver; el
origen del café se expone con su descripción.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · El precio respeta la regla del parcial (Prioridad: P1)

Como dueño de la cafetería, quiero que el precio de cada producto sea
`gramos × precio por gramo del origen + precio base`, igual en el menú, en el pedido y en los
reportes.

**Prueba independiente**: consultar `producto(id)` del «Espresso Mediano Colombia» y comprobar
`precio: 7360`.

**Criterios de aceptación**:

- **CA-1**: **Dado** el catálogo inicial, **cuando** se consulta el precio del «Espresso Mediano
  Colombia», **entonces** es `7360` (27 g × 180 + 2500). Es el caso testigo del enunciado.
- **CA-2**: **Dado** el catálogo inicial, **cuando** se consultan los precios de «Espresso Pocillo
  Colombia», «Espresso Taza grande Etiopía» y «Filtrado Taza grande Brasil», **entonces** son
  `5740`, `11140` y `6700`.
- **CA-3**: **Dado** la pastelería, **cuando** se consulta su precio, **entonces** el Muffin vale
  `2500` y la torta selva negra `4200` (solo precio base).
- **CA-4**: **Dado** los 20 productos, **cuando** se consulta `productos { nombre precio }`,
  **entonces** cada `precio` es igual a `calcularPrecio(fila)` de ese producto (se recorre el
  catálogo entero).
- **CA-5**: **Dado** un producto cuyo `precio_base` se cambia en la base, **cuando** se vuelve a
  consultar, **entonces** el precio refleja el cambio (no hay precio cacheado ni guardado aparte).
- **CA-6**: **Dado** el código de `src/graphql/`, **cuando** se busca una cuenta de precio (uso de
  `precio_base` o `precio_por_gramo` en operaciones aritméticas), **entonces** no existe: el único
  lugar que calcula es `calcularPrecio()` en `src/catalogo.ts` (lo verifica un control de
  `check:security`, ver plan).

### Historia 2 · El cliente ve de dónde viene el café (Prioridad: P2)

**Criterios de aceptación**:

- **CA-7**: **Dado** un café de Etiopía, **cuando** se consulta `variedad { nombre descripcion }`,
  **entonces** devuelve `nombre: "Etiopía"` y la descripción de `NOTAS_ORIGEN`
  («Acidez muy viva, cuerpo ligero, notas frutales.»).
- **CA-8**: **Dado** un producto de pastelería, **cuando** se consulta `variedad`, **entonces** es
  `null`.

### Casos borde

- `precio_base` o `precio_por_gramo` llegan de PostgreSQL como texto (`"2500.00"`):
  `calcularPrecio()` ya los convierte con `Number()`. El resultado es entero porque los valores del
  catálogo son enteros; el campo `precio` es `Int`.
- Un precio con decimales (dato cargado a mano) → se redondea al peso más cercano con `Math.round`
  en el resolver **después** de `calcularPrecio()`, para no violar el tipo `Int`.

## Requisitos *(obligatorio)*

- **FR-001**: `Producto.precio` MUST obtenerse llamando a `calcularPrecio()` de `src/catalogo.ts`.
- **FR-002**: Ningún resolver, servicio nuevo ni el front MUST calcular precios por su cuenta.
- **FR-003**: `Producto.variedad` MUST devolver `{ nombre, descripcion }` con la descripción de
  `NOTAS_ORIGEN`, o `null` si el producto no tiene origen.
- **FR-004**: El precio MUST ser un entero en pesos.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Variedad { nombre: String!  descripcion: String! }

type Producto {
  # ...campos de la spec 002
  variedad: Variedad
  precio: Int!            # resultado de calcularPrecio(), en pesos
}
```

## Casos de error

No hay errores propios: son campos de lectura. Una variedad en la base que no esté en
`NOTAS_ORIGEN` es un dato inválido y se responde con descripción vacía `""` (no rompe el menú).

## Riesgos de seguridad

- **Integridad del precio (manipulación de precios)**: si el precio se calculara en el front o se
  aceptara del cliente, se podría pagar menos. Mitigación: el precio solo se calcula en el servidor
  y el SDL no tiene ningún input con precio (lo usa también `crearPedido`, spec 004).

## Criterios de éxito

- **SC-001**: Los tests del TP4 «el precio final se calcula como costo del café + precio base» y
  «los precios del parcial se respetan en todo el catálogo» tienen su equivalente GraphQL en verde
  (CA-2 a CA-4).
- **SC-002**: Hay un solo lugar del código que calcula precios.

## Supuestos

- La regla de precio no cambia (constitución, principio IV).
- Fuera de alcance: subtotales y total del pedido (004).
