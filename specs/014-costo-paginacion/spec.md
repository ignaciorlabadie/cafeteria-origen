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

- **Dado** una operación cuyo costo estimado supera 1000.
- **Cuando** se envía a `/graphql`.
- **Entonces** se rechaza con `TOO_MANY_REQUESTS` antes de tocar la base.

### CA-2 — Operación legítima

- **Dado** la consulta del menú y la cola de la barra.
- **Cuando** se ejecutan.
- **Entonces** su costo está por debajo de 1000 y funcionan.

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
- **Entonces** sigue making ≤ 6 consultas SQL.

### CA-10 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-04.
- **Entonces** falla si no hay límite de costo o si alguna lista no tiene `limit` máximo.

## 3. Contrato SDL

```graphql
type Query {
  productos(filtro: FiltroProductos, limit: Int, offset: Int): [Producto!]!
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!
  resenas(limit: Int, offset: Int): [Resena!]!
  usuarios(limit: Int, offset: Int): [Usuario!]!
  reportePorOrigen(desde: String, hasta: String, limit: Int, offset: Int): [ReporteOrigen!]!
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Costo > 1000 | `TOO_MANY_REQUESTS` | `La consulta es demasiado costosa.` |
| `limit` fuera de 1..50 | `BAD_USER_INPUT` | `El límite debe estar entre 1 y 50.` |
| `offset` negativo | `BAD_USER_INPUT` | `El desplazamiento no puede ser negativo.` |

## 5. Diseño

### Costo

- `src/graphql/seguridad.ts` con `calcularCosto(documento)`:
  - recorre la operación;
  - cada campo raíz suma 1;
  - cada lista suma `1 + limit` (usa el `limit` del argumento o 20 por defecto);
  - cada campo anidado suma 1;
  - los alias se recorren y suman;
  - si el costo > `MAX_COSTO = 1000`, lanza `ErrorLimite`.
- Se ejecuta como regla de validación, antes de resolver.

### Paginación

- `Paginacion { limit, offset }` con Zod: `limit` entero 1..50 (default 20), `offset` entero ≥ 0
  (default 0).
- Los servicios reciben `limit` y `offset` y arman `LIMIT $n OFFSET $m` parametrizado.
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
2. Implementar `calcularCosto` y el umbral 1000.
3. Aplicar paginación en los servicios.
4. Tests de CA-1 a CA-10.

## 8. Fuera de alcance

- Paginación por cursor.
- Costo persistido o cuotas por usuario.
- Optimización de consultas SQL.

## 9. Decisiones y preguntas resueltas

- Default 20, máximo 50.
- Costo máximo 1000 por operación.
- El costo se calcula antes de ejecutar y usa el `limit` real.
