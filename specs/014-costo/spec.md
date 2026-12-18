# Especificación: 014 · Costo máximo por operación y `limit` en las listas (falla 28)

**Rama**: `feature/014-costo`

**Creada**: 2026-12-12

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Emmanuel

**Depende de**: 001 (`formatError`, errores), 002 (`productos`), 006 (`pedidos`, `Mesa.pedidos`),
007 (`resenas`), 009 (`usuarios`), 013 (profundidad), 012 (alias).

**Entrada**: el límite de profundidad (013) y el de alias (012) no alcanzan: una consulta poco
profunda puede seguir siendo carísima si anida **listas dentro de listas**. Por ejemplo,
`pedidos { mesa { pedidos { items { producto { nombre } } } } }` tiene profundidad 5, pero devuelve
pedidos × pedidos de cada mesa × ítems: cientos de miles de objetos. Además, hoy ninguna lista tiene
tope: `productos`, `pedidos`, `resenas` y `usuarios` devuelven todas las filas de la tabla.

Esta spec agrega dos defensas:

1. **Paginación con tope**: cada lista que crece con los datos recibe `limit` (1 a 100, por defecto
   50) y `offset` (0 o más, por defecto 0).
2. **Costo máximo por operación**: antes de ejecutar, se estima el costo de la operación y se
   rechaza la que supera 10 000, sin llegar a ningún resolver.

## Cómo se calcula el costo

El costo de una operación es la suma del costo de sus campos raíz. El costo de un campo es:

| Campo | Costo |
|---|---|
| Escalar o enum (`id`, `nombre`, `estado`…) | 0 |
| Objeto (`mesa`, `producto`, `variedad`, `yo`, `pedido(id)`…) | 1 + costo de su selección |
| Lista **con** `limit` (`productos`, `pedidos`, `resenas`, `usuarios`, `Mesa.pedidos`) | n × (1 + costo de su selección) |
| Lista **sin** `limit` (`Pedido.items`, `reportePorOrigen`) | 20 × (1 + costo de su selección) |
| Campo de introspección (`__schema`, `__type`, `__typename`) | 0 |

- **n** es el `limit` de la operación (literal o variable) **acotado a 1–100**; si no se indica,
  vale 50. Acotarlo hace que un `limit` inválido llegue al resolver y responda `BAD_USER_INPUT`
  (CA-12), que es el error que explica el problema.
- `Pedido.items` vale 20 porque un pedido tiene como máximo 20 ítems (spec 004). `reportePorOrigen`
  tiene una fila por origen y el catálogo tiene menos de 20.
- Los fragmentos (con nombre o en línea) cuestan lo que cuesta su selección, cada vez que se usan.

Costos medidos con esta regla (12/12, esquema de la 001 con el SDL de esta spec):

| Operación | Costo | Resultado |
|---|---|---|
| `CatalogoSitio`: `productos(filtro) { id nombre tipo tamanio precio variedad { nombre } }` | 50 × 2 = **100** | Se acepta |
| `ResenasSitio`: `resenas { id autor texto puntaje }` | 50 × 1 = **50** | Se acepta |
| `ColaBarra` (020): dos alias de `pedidos(estado)` con `mesa { numero }` e `items { cantidad producto { nombre } }` | 2 × 50 × 42 = **4 200** | Se acepta |
| 010 CA-1: `pedidos { … mesa { numero } items { … producto { nombre precio } } }` | 50 × 42 = **2 100** | Se acepta |
| 013 `query Seis` (profundidad 6) | **5 102** | Se acepta |
| `query Limite99`: `pedidos(limit: 99) { mesa { pedidos(limit: 99) { id } } }` | 99 × 101 = **9 999** | Se acepta |
| `query Limite100`: `pedidos(limit: 100) { mesa { pedidos(limit: 100) { id } } }` | 100 × 102 = **10 200** | **Se rechaza** |
| `query Cara`: `pedidos(limit: 100) { mesa { pedidos(limit: 100) { items { producto { nombre } } } } }` | **410 200** | **Se rechaza** |

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Una consulta demasiado costosa no se ejecuta (Prioridad: P1)

Como responsable de la disponibilidad del local, quiero que una sola petición no pueda pedirle a la
base cientos de miles de filas, para que el menú siga respondiendo aunque alguien abuse de la API.

**Prueba independiente**: enviar `query Cara` como barista y comprobar el error, que no se ejecutó
ninguna consulta SQL y que el tiempo de respuesta es bajo.

**Criterios de aceptación**:

- **CA-1**: **Dado** un barista, **cuando** envía `query Cara`, **entonces** responde un único error
  con `extensions.code = TOO_MANY_REQUESTS` y el mensaje «La consulta supera el costo máximo
  permitido (10000).», sin `data`.
- **CA-2**: **Dado** la consulta de CA-1, **cuando** se procesa, **entonces** no se ejecuta ningún
  resolver ni ninguna consulta SQL (`consultasEjecutadas()` no cambia).
- **CA-3**: **Dado** `query Limite100` (costo 10 200), **cuando** se envía, **entonces** se rechaza
  igual que en CA-1; **y dado** `query Limite99` (costo 9 999), **cuando** se envía, **entonces** no
  tiene errores `TOO_MANY_REQUESTS`.
- **CA-4**: **Dado** `query Limite100` escrita con una variable (`query L($n: Int) { pedidos(limit:
  $n) { mesa { pedidos(limit: $n) { id } } } }`), **cuando** se envía con `{ "n": 100 }`,
  **entonces** se rechaza; **y cuando** se envía con `{ "n": 99 }`, **entonces** se acepta.
- **CA-5**: **Dado** el cuerpo de `query Limite100` movido a un fragmento
  (`fragment P on Mesa { pedidos(limit: 100) { id } }`) y a un fragmento en línea, **cuando** se
  envía, **entonces** también se rechaza.
- **CA-6**: **Dado** una mutación cara (`crearPedido(input: …) { mesa { pedidos(limit: 100) { mesa {
  pedidos(limit: 100) { id } } } } }`, costo 10 202), **cuando** se envía, **entonces** se rechaza y
  **no se crea ningún pedido** (la cantidad de filas de `pedidos` no cambia).
- **CA-7**: **Dado** un anónimo, **cuando** envía `query Cara`, **entonces** recibe
  `TOO_MANY_REQUESTS` y no `UNAUTHENTICATED`: el costo se controla antes de ejecutar, para cualquier
  usuario.
- **CA-8**: **Dado** `query Cara` enviada por HTTP a `POST /graphql`, **cuando** responde,
  **entonces** el estado HTTP es 400 (no 500) y el cuerpo tiene el error de CA-1.

### Historia 2 · Las listas tienen tope y se pueden paginar (Prioridad: P1)

Como integrante del personal, quiero pedir los pedidos o las reseñas de a páginas, para que una
lista larga no traiga la tabla entera de una sola vez.

**Prueba independiente**: sembrar 60 reseñas y pedir `resenas` sin argumentos, con `limit` y con
`offset`.

**Criterios de aceptación**:

- **CA-9**: **Dado** 60 reseñas, **cuando** se pide `resenas { id }` sin argumentos, **entonces**
  devuelve las 50 más nuevas (el orden de la 007).
- **CA-10**: **Dado** las 60 reseñas, **cuando** se pide `resenas(limit: 10, offset: 0)` y después
  `resenas(limit: 10, offset: 10)`, **entonces** cada página trae 10, no se repite ningún id y la
  segunda empieza donde terminó la primera.
- **CA-11**: **Dado** un admin, **cuando** pide con `limit: 2` cada lista paginada (`productos`,
  `pedidos`, `usuarios` y `pedido(id) { mesa { pedidos(limit: 2) { id } } }`), **entonces** cada una
  devuelve como máximo 2 elementos, en el mismo orden que sin `limit`.
- **CA-12**: **Dado** `productos(limit: 0)`, `productos(limit: 101)` o `pedidos(limit: 1000)`,
  **cuando** se envía, **entonces** responde `BAD_USER_INPUT` con «El límite debe estar entre 1 y
  100.» y no se ejecuta la consulta SQL de la lista.
- **CA-13**: **Dado** `resenas(offset: -1)`, **cuando** se envía, **entonces** responde
  `BAD_USER_INPUT` con «El desplazamiento no puede ser negativo.».
- **CA-14**: **Dado** `offset` mayor que la cantidad de filas, **cuando** se pide la lista,
  **entonces** devuelve `[]`, sin error.

### Historia 3 · Las pantallas actuales no cambian (Prioridad: P1)

**Criterios de aceptación**:

- **CA-15**: **Dado** las operaciones del front (`CatalogoSitio`, `ResenasSitio`, `CrearPedido`,
  `SesionSitio`) y la `ColaBarra` de la 020, **cuando** se envían sin `limit`, **entonces** ninguna
  recibe `TOO_MANY_REQUESTS` y `CatalogoSitio` devuelve los 20 productos sembrados.
- **CA-16**: **Dado** la consulta de introspección completa de `getIntrospectionQuery()` en test,
  **cuando** se envía, **entonces** no se rechaza por costo (la usa el CA-2 de la 001).
- **CA-17**: **Dado** `query Seis` de la 013, **cuando** se envía como admin, **entonces** no recibe
  `TOO_MANY_REQUESTS`.

### Casos borde

- `limit` con variable sin valor (`$n` no enviada) → vale 50, igual que si no se escribe.
- `limit: null` explícito → se trata como no indicado (50).
- Una consulta de 10 alias de `productos(limit: 100) { variedad { nombre } }` cuesta 2 000: la frenan
  el límite de alias (012) y no este, porque no es cara.
- Mismo campo repetido sin alias: GraphQL lo fusiona en la respuesta, pero el costo se cuenta por
  cada aparición (estimación conservadora).

## Requisitos *(obligatorio)*

- **FR-001**: Toda operación (query o mutation) MUST estimarse con la regla de costo de esta spec
  **antes de ejecutar ningún resolver**, usando los valores de las variables.
- **FR-002**: Una operación con costo mayor a `COSTO_MAXIMO = 10000` MUST rechazarse con
  `TOO_MANY_REQUESTS` y un mensaje fijo, en todos los entornos.
- **FR-003**: `productos`, `pedidos`, `resenas`, `usuarios` y `Mesa.pedidos` MUST aceptar
  `limit: Int` y `offset: Int`; sin `limit` devuelven como máximo 50 (`LIMIT_POR_DEFECTO`).
- **FR-004**: `limit` fuera de 1–100 (`LIMIT_MAXIMO = 100`) y `offset` negativo MUST responder
  `BAD_USER_INPUT`, validados con Zod en el resolver, antes de llamar al servicio.
- **FR-005**: El recorte MUST hacerse en la base con `LIMIT $n OFFSET $m` parametrizado, sobre el
  orden estable que ya tiene cada lista (todas terminan en `id`).
- **FR-006**: Las constantes (`COSTO_MAXIMO`, `LIMIT_MAXIMO`, `LIMIT_POR_DEFECTO`,
  `TAMANIO_LISTA_SIN_LIMIT`) MUST vivir en `src/graphql/seguridad.ts`.
- **FR-007**: El mensaje de error MUST ser fijo, en castellano, y no incluir el costo calculado ni el
  nombre de la operación.

## Contrato

Cambian los argumentos de cinco campos. El resto del SDL de la 001 queda igual.

```graphql
type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!   # BARISTA, MOZO, ADMIN
}

type Query {
  productos(filtro: FiltroProductos, limit: Int, offset: Int): [Producto!]!
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int, offset: Int): [Pedido!]!   # BARISTA, MOZO, ADMIN
  resenas(limit: Int, offset: Int): [Resena!]!
  usuarios(limit: Int, offset: Int): [Usuario!]!                                   # ADMIN
  # producto, pedido, reportePorOrigen y yo no cambian
}
```

`limit` y `offset` son opcionales y sin valor por defecto en el SDL: el valor por defecto vive en una
sola constante del servidor (FR-006). El SDL de referencia de la 001 (`specs/001-esquema-base/spec.md`)
se actualiza con estos argumentos en el commit en rojo de esta spec (ver `plan.md`, D6).

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Costo mayor a 10 000 | `TOO_MANY_REQUESTS` | «La consulta supera el costo máximo permitido (10000).» | CA-1 a CA-8 |
| `limit` fuera de 1–100 | `BAD_USER_INPUT` | «El límite debe estar entre 1 y 100.» | CA-12 |
| `offset` negativo | `BAD_USER_INPUT` | «El desplazamiento no puede ser negativo.» | CA-13 |

## Riesgos de seguridad

- **Falla 28 (DoS por costo)**: listas anidadas multiplican el trabajo; el costo se calcula y corta
  antes de ejecutar (CA-2), con los valores reales de las variables (CA-4).
- **Estimación, no medición**: la regla supone listas llenas (n filas, 20 ítems). Puede rechazar una
  consulta que en la práctica devolvería poco; es preferible a dejar pasar una cara. Los valores se
  midieron contra las pantallas reales (CA-15) para no romper ninguna.
- **Evasión por fragmentos o variables**: el cálculo sigue fragmentos y lee variables (CA-4, CA-5);
  no alcanza con mirar los literales del texto.
- **Autorización**: el costo se controla antes que el rol (CA-7). Así un anónimo no puede usar una
  consulta cara para cargar la base aunque después reciba `FORBIDDEN`.
- **Complementa, no reemplaza**: la 013 corta la profundidad, la 012 los alias y la 015 el batching;
  esta spec corta lo que queda (anchura × listas). El límite de 100 KB (018) acota el tamaño del
  documento que hay que recorrer.
- **Fallas 1–4**: `limit` y `offset` llegan a SQL como parámetros, nunca interpolados (FR-005).

## Criterios de éxito

- **SC-001**: 0 consultas SQL ejecutadas para una operación de costo mayor a 10 000.
- **SC-002**: ninguna lista de la API devuelve más de 100 elementos en una respuesta.
- **SC-003**: las pantallas del sitio, la barra (020) y el menú de mesa (023) funcionan sin cambios en
  sus operaciones.
- **SC-004**: `SEGURIDAD-GRAPHQL.md` documenta la falla 28 con `query Cara` y la respuesta antes y
  después.

## Supuestos

- 10 000, 100 y 50 son decisiones del grupo: el enunciado pide «un límite de costo» y «un `limit`
  máximo» sin fijar valores. Se eligieron para que la `ColaBarra` (4 200) y la `query Seis` (5 102)
  entren con margen y que dos listas anidadas al máximo (10 200) no.
- El catálogo sembrado tiene 20 productos, menos que el `limit` por defecto: el menú no necesita
  paginar. Si el catálogo supera 50 productos, el front tendrá que pasar `limit` (fuera de alcance).
- Fuera de alcance: paginación por cursor (`after`, `first`), contar el total de filas y paginar en el
  front.
