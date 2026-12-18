# Especificación: 010 · Sin N+1 con DataLoader

**Rama**: `feature/010-dataloader`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: A y B

**Depende de**: 004 (pedidos e ítems), 006 (`pedidos` y `Mesa.pedidos`).

**Entrada**: la pantalla de la barra pide muchos pedidos con sus ítems, productos y mesas en una
sola consulta GraphQL. Sin agrupar, cada pedido dispara consultas propias (N+1). Con DataLoader la
cantidad de consultas SQL no depende de cuántos pedidos haya.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · La cola de la barra hace pocas consultas (Prioridad: P1)

Como responsable del rendimiento, quiero que listar 20 pedidos con todo su detalle cueste lo mismo
en consultas que listar 2.

**Prueba independiente**: contar consultas con `consultasEjecutadas()` de `src/db.ts` alrededor de
una operación.

**Criterios de aceptación**:

- **CA-1**: **Dado** 20 pedidos en distintas mesas, cada uno con 2 o 3 ítems de productos variados,
  **cuando** un barista ejecuta
  `pedidos { id estado mesa { numero } items { cantidad subtotal producto { nombre precio } } }`,
  **entonces** se ejecutan **como máximo 3** consultas SQL (pedidos con su mesa, ítems de todos los
  pedidos, productos de todos los ítems).
- **CA-2**: **Dado** la misma consulta con 2 pedidos y con 20 pedidos, **cuando** se cuentan las
  consultas, **entonces** la cantidad es la misma (no crece con N).
- **CA-3**: **Dado** 20 pedidos de 5 mesas, **cuando** un barista ejecuta
  `pedidos { mesa { pedidos(estado: PENDIENTE) { id } } }`, **entonces** los pedidos de las mesas se
  obtienen con **una** consulta agrupada (como máximo 2 consultas en total).
- **CA-4**: **Dado** el resultado de CA-1, **cuando** se compara con el que daba la versión sin
  loaders, **entonces** los datos son los mismos (mismos pedidos, ítems, productos y precios, en el
  mismo orden).

### Historia 2 · La caché no se comparte entre peticiones (Prioridad: P1)

**Criterios de aceptación**:

- **CA-5**: **Dado** dos peticiones seguidas, **cuando** entre una y otra cambia el `precio_base` de
  un producto, **entonces** la segunda ve el precio nuevo (los loaders se crean por petición).
- **CA-6**: **Dado** dos contextos creados con `crearContexto`, **cuando** se comparan sus loaders,
  **entonces** son instancias distintas (un usuario no ve la caché de otro).

### Historia 3 · Los ids inexistentes no rompen el lote (Prioridad: P2)

**Criterios de aceptación**:

- **CA-7**: **Dado** un loader de productos al que se le piden ids existentes e inexistentes en el
  mismo lote, **cuando** se resuelve, **entonces** devuelve el producto para los existentes y `null`
  para el resto, en el mismo orden que las claves pedidas.

## Requisitos *(obligatorio)*

- **FR-001**: Las relaciones `Pedido.items`, `ItemPedido.producto` y `Mesa.pedidos` MUST resolverse
  con DataLoaders.
- **FR-002**: Los loaders MUST crearse en `crearContexto` para cada petición y nunca reutilizarse.
- **FR-003**: Cada función de lote MUST hacer una sola consulta parametrizada con
  `= ANY($1::int[])` y devolver los resultados en el orden de las claves.
- **FR-004**: `Pedido.mesa` MUST seguir resolviéndose desde la fila del pedido (`LEFT JOIN`), sin
  consulta extra.
- **FR-005**: Ningún resolver MUST hacer una consulta SQL por ítem de una lista.

## Contrato

Sin cambios en el SDL: es una mejora interna. Los tipos involucrados son `Pedido`, `ItemPedido`,
`Producto` y `Mesa` (specs 004 y 006).

## Casos de error

No hay errores nuevos. Si una función de lote falla (error de la base), cada campo afectado responde
`INTERNAL_SERVER_ERROR` genérico vía `formatError` (001).

## Riesgos de seguridad

- **Fuga entre usuarios**: una caché compartida podría mostrar datos de otra sesión; los loaders son
  por petición (CA-6).
- **Falla 28 (costo)**: el N+1 multiplica el costo de una consulta anidada; este cambio lo baja, y la
  014 agrega el límite de costo por operación.
- **Autorización**: el loader de `Mesa.pedidos` se usa **después** de `requiereRol` en el resolver del
  campo (006); el lote no saltea el control.

## Criterios de éxito

- **SC-001**: CA-1 se cumple con 20 pedidos: ≤ 3 consultas (sin loaders: 1 + 20 + hasta 60).
- **SC-002**: `REST-VS-GRAPHQL.md` registra la cantidad de consultas antes y después.

## Supuestos

- Se usa `dataloader` 2.2.3, ya instalada en la Fase 0.
- El contador de `src/db.ts` (`consultasEjecutadas`, `reiniciarContador`) ya existe desde la Fase 0.
