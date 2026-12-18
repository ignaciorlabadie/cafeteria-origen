# Especificación: 013 · Profundidad máxima de las consultas (falla 27)

**Rama**: `feature/013-profundidad`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Depende de**: 001.

**Entrada**: el esquema tiene un ciclo (`Pedido.mesa → Mesa.pedidos → Pedido.mesa → …`) que permite
armar consultas arbitrariamente profundas, cada nivel multiplicando el trabajo del servidor. Se
rechaza antes de ejecutar toda operación con más de 6 niveles de anidamiento.

## Definición de profundidad

Se usa la de `graphql-depth-limit` (ya instalada): los campos raíz de la operación tienen
profundidad 0 y cada selección anidada suma 1. Los campos de introspección (`__…`) no cuentan.
Medido el 07/12 contra el esquema de la 001:

```graphql
# Profundidad 6: se acepta
query Seis { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { numero } } } } } } }

# Profundidad 7: se rechaza
query Siete { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } }
```

La consulta legítima más profunda del front (`pedidos { items { producto { variedad { nombre } } } }`)
tiene profundidad 4.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Una consulta demasiado profunda no se ejecuta (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** cualquier entorno, **cuando** se envía `query Siete` (profundidad 7),
  **entonces** responde un error con `extensions.code = GRAPHQL_VALIDATION_FAILED` y el mensaje
  «La consulta supera la profundidad máxima permitida (6).», sin `data`.
- **CA-2**: **Dado** la consulta de CA-1, **cuando** se procesa, **entonces** no se ejecuta ningún
  resolver ni ninguna consulta SQL (`consultasEjecutadas()` no cambia).
- **CA-3**: **Dado** una consulta de profundidad 7 escondida en fragmentos
  (`fragment F on Mesa { pedidos { mesa { pedidos { id } } } }` usado dentro de otro nivel),
  **cuando** se envía, **entonces** también se rechaza.
- **CA-4**: **Dado** una mutación de profundidad 7 (`crearPedido(…) { mesa { pedidos { mesa {
  pedidos { mesa { pedidos { id } } } } } } }`), **cuando** se envía, **entonces** se rechaza y no se
  crea ningún pedido.
- **CA-5**: **Dado** una consulta de profundidad 100 generada por un script, **cuando** se envía,
  **entonces** se rechaza con el mismo error y responde en menos de 1 segundo.

### Historia 2 · Las consultas normales no se ven afectadas (Prioridad: P1)

**Criterios de aceptación**:

- **CA-6**: **Dado** `query Seis` (profundidad 6), **cuando** se envía, **entonces** no tiene errores
  de validación (los errores de ejecución, como un `FORBIDDEN` de autorización, no son parte de esta
  spec).
- **CA-7**: **Dado** la consulta de introspección completa de `getIntrospectionQuery()` en test,
  **cuando** se envía, **entonces** no se rechaza por profundidad (los campos `__` no cuentan; la
  usa el test CA-2 de la 001).

## Requisitos *(obligatorio)*

- **FR-001**: Toda operación MUST validarse con un límite de profundidad de 6 antes de ejecutarse.
- **FR-002**: El límite MUST aplicarse en todos los entornos.
- **FR-003**: El mensaje MUST ser fijo, en castellano, y no incluir el nombre de la operación.
- **FR-004**: El límite MUST definirse en `src/graphql/seguridad.ts` como constante
  (`PROFUNDIDAD_MAXIMA = 6`).

## Contrato

Sin cambios en el SDL.

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Profundidad mayor a 6 | `GRAPHQL_VALIDATION_FAILED` | «La consulta supera la profundidad máxima permitida (6).» | CA-1, CA-3 a CA-5 |

## Riesgos de seguridad

- **Falla 27 (DoS por profundidad)**: el ciclo `Pedido ↔ Mesa` permite multiplicar el trabajo en cada
  nivel. La validación corta antes de ejecutar (CA-2).
- **No reemplaza al límite de costo**: una consulta ancha y poco profunda (muchos campos o alias)
  sigue siendo cara; eso lo cubren la 012 (alias) y la 014 (costo).
- **Mensaje original**: `graphql-depth-limit` incluye el nombre de la operación en el mensaje; se
  reemplaza por uno fijo (FR-003).

## Criterios de éxito

- **SC-001**: 0 resolvers ejecutados para consultas de profundidad mayor a 6.
- **SC-002**: `SEGURIDAD-GRAPHQL.md` documenta la falla 27 con la consulta de ataque y la respuesta
  antes y después.

## Supuestos

- 6 es el valor que fija el enunciado.
