# Especificación: 012 · Límite de alias y rate limit por intento (falla 26)

**Rama**: `feature/012-alias-rate`

**Creada**: 2026-12-08

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ramiro Stallone

**Depende de**: 001 y 008 (el rate limit contado por intento ya lo implementa la 008).

**Entrada**: con alias, una sola operación repite el mismo campo muchas veces
(`a1: login(…) a2: login(…) …`, `p1: productos { … } p2: productos { … } …`). Sirve para probar
contraseñas sin que el rate limit por petición lo note y para multiplicar el trabajo del servidor
sin hacer más peticiones. Se rechaza antes de ejecutar toda operación con más de 10 alias, y el
login cuenta cada intento ejecutado, no cada petición.

## Definición: alias de una operación

Se cuenta cada campo escrito con alias (`nombre: campo`) en la operación que se va a ejecutar,
incluidos los que llegan por fragmentos. Un fragmento cuenta sus alias **cada vez que se usa**: si
`fragment F` tiene 5 alias y la operación lo usa dentro de dos campos, suma 10. Los campos sin alias
no cuentan, aunque se repitan (GraphQL los fusiona en una sola respuesta).

```graphql
# 10 alias: se acepta
query Diez { a1: yo { id } a2: yo { id } … a10: yo { id } }

# 11 alias: se rechaza
query Once { a1: yo { id } a2: yo { id } … a11: yo { id } }
```

El front no usa alias; la operación con más alias de los tests es la de la 008 (CA-9), con 6.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Una operación con demasiados alias no se ejecuta (Prioridad: P1)

Como dueño de la cafetería, quiero que nadie pueda multiplicar una consulta o un login dentro de una
sola petición.

**Criterios de aceptación**:

- **CA-1**: **Dado** cualquier entorno, **cuando** se envía `query Once` (11 alias), **entonces**
  responde un error con `extensions.code = GRAPHQL_VALIDATION_FAILED` y el mensaje «La consulta
  supera la cantidad máxima de alias permitida (10).», sin `data`.
- **CA-2**: **Dado** una mutación con 11 alias de `login` (cada uno consultaría la base), **cuando**
  se procesa, **entonces** no se ejecuta ningún resolver ni ninguna consulta SQL
  (`consultasEjecutadas()` no cambia).
- **CA-3**: **Dado** alias escondidos en fragmentos (`fragment F` con 5 alias usado dentro de
  `x: yo { ...F }` y `y: yo { ...F }`, 12 en total), **cuando** se envía, **entonces** también se
  rechaza con el mismo error.
- **CA-4**: **Dado** una mutación con 11 alias de `login` con contraseña incorrecta, **cuando** se
  envía 6 veces seguidas, **entonces** cada vez se rechaza con el error de CA-1 y no se cuenta ningún
  intento: después, un login correcto de esa cuenta entra (no responde `TOO_MANY_REQUESTS`).
- **CA-5**: **Dado** una operación con 1000 alias generada por un script, **cuando** se envía,
  **entonces** se rechaza con el mismo error y responde en menos de 1 segundo.

### Historia 2 · Las operaciones normales no se ven afectadas (Prioridad: P1)

**Criterios de aceptación**:

- **CA-6**: **Dado** `query Diez` (10 alias), **cuando** se envía, **entonces** no tiene errores de
  validación.
- **CA-7**: **Dado** una operación sin alias que repite el mismo campo 20 veces (`yo { id } yo { id }
  …`), **cuando** se envía, **entonces** no se rechaza por alias.
- **CA-8**: **Dado** `NODE_ENV=production`, **cuando** se envía `query Once`, **entonces** el mensaje
  es el mismo de CA-1 (no se reemplaza por el genérico «La consulta no es válida.» de la 017).

### Historia 3 · El rate limit del login cuenta intentos, no peticiones (Prioridad: P1)

Lo implementa la 008 (CA-8 a CA-10) y sus tests siguen en verde. Esta spec agrega el caso del
límite:

- **CA-9**: **Dado** una cuenta sin intentos, **cuando** se envían 5 peticiones de 10 alias de
  `login` (el máximo permitido) con contraseña incorrecta, **entonces** cada una responde un solo
  `UNAUTHENTICATED`, y la 6.ª petición, aunque tenga un solo `login` con la contraseña correcta,
  responde `TOO_MANY_REQUESTS`: cada petición contó un intento, no cero ni diez.

### Casos borde

- Un documento con varias operaciones se evalúa operación por operación: solo importa el máximo de
  cada una, no la suma del documento.
- Un fragmento que se usa a sí mismo (ciclo) lo rechaza la validación estándar de GraphQL; el conteo
  no entra en un bucle infinito.
- Un fragmento usado muchas veces de forma anidada (bomba de fragmentos) se cuenta sin expandirlo:
  el total crece rápido y se rechaza igual.

## Requisitos *(obligatorio)*

- **FR-001**: Toda operación MUST validarse con un límite de 10 alias antes de ejecutarse.
- **FR-002**: El límite MUST aplicarse en todos los entornos.
- **FR-003**: El mensaje MUST ser fijo, en castellano, sin el nombre de la operación ni los alias.
- **FR-004**: El límite MUST definirse en `src/graphql/seguridad.ts` como constante
  (`ALIAS_MAXIMO = 10`) y sumarse a `reglasDeValidacion`.
- **FR-005**: El rate limit del login MUST contar cada ejecución del resolver (spec 008), de modo que
  una operación rechazada por alias no cuente intentos.

## Contrato

Sin cambios en el SDL.

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Más de 10 alias | `GRAPHQL_VALIDATION_FAILED` | «La consulta supera la cantidad máxima de alias permitida (10).» | CA-1 a CA-5, CA-8 |
| Login bloqueado | `TOO_MANY_REQUESTS` | «Demasiados intentos. Probá de nuevo en unos minutos.» | CA-9 |

## Riesgos de seguridad

- **Falla 26 (abuso de alias)**: sin límite, una petición prueba N contraseñas o ejecuta N veces una
  consulta cara. La validación corta antes de ejecutar (CA-2) y el login cuenta por intento (CA-9).
- **Fragmentos**: contar solo los alias escritos en la operación dejaría pasar los que llegan por
  fragmentos (CA-3).
- **No reemplaza al límite de costo**: 10 alias de una lista grande siguen siendo caros; eso lo cubre
  la 014.
- **Valor del límite**: 10 deja margen a la 008 (6 alias de login en su CA-9) y a cualquier pantalla
  que pida dos o tres veces el mismo campo con argumentos distintos.

## Criterios de éxito

- **SC-001**: 0 resolvers ejecutados para operaciones con más de 10 alias.
- **SC-002**: `SEGURIDAD-GRAPHQL.md` documenta la falla 26 con el ataque y la respuesta antes y
  después.

## Supuestos

- El enunciado no fija el número; 10 es la decisión del grupo y queda como constante.
