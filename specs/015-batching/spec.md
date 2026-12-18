# Especificación: 015 · Batching deshabilitado (falla 29)

**Rama**: `feature/015-batching`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Depende de**: 001.

**Entrada**: una petición HTTP con un arreglo de operaciones (batching) multiplica el trabajo por
petición y esquiva los límites que se cuentan por petición (rate limit por IP, límite de costo por
operación). El front no lo necesita: se deshabilita de forma explícita.

## Situación actual (medida el 07/12 contra la app en Docker)

`POST /graphql` con `[{"query":"query A { yo { id } }"},{"query":"query B { yo { id } }"}]` responde
HTTP 400 con `{"errors":[{"message":"Operation batching disabled.","extensions":{"code":
"BAD_REQUEST"}}]}`. Hoy está deshabilitado **solo por el valor por defecto** de Apollo 4
(`allowBatchedHttpRequests: false`): una actualización o un cambio de configuración lo podría
habilitar sin que ningún test lo note. El mensaje está en inglés.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Una petición, una operación (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** el servidor, **cuando** llega un `POST /graphql` cuyo cuerpo es un arreglo de 2
  operaciones, **entonces** responde HTTP 400 con un error `extensions.code = BAD_REQUEST` y el
  mensaje «No se permite enviar varias operaciones en una misma petición.».
- **CA-2**: **Dado** un arreglo de 10 mutaciones `crearPedido` válidas, **cuando** se envía,
  **entonces** no se ejecuta ninguna: la cantidad de pedidos en la base no cambia.
- **CA-3**: **Dado** un arreglo con una sola operación (`[{ "query": … }]`), **cuando** se envía,
  **entonces** también se rechaza: el cuerpo tiene que ser un objeto, no un arreglo.
- **CA-4**: **Dado** un documento con dos operaciones con nombre (`query A … query B …`) y
  `operationName: "A"`, **cuando** se envía, **entonces** solo se ejecuta `A` (el documento puede
  tener varias definiciones, pero se ejecuta una sola por petición).
- **CA-5**: **Dado** un documento con dos operaciones y sin `operationName`, **cuando** se envía,
  **entonces** responde HTTP 400 con `extensions.code = BAD_REQUEST` y el mensaje «La petición tiene
  varias operaciones: indicá cuál ejecutar con operationName.», no ejecuta ninguna y no registra un
  error interno en el log. Hoy (medido el 07/12) responde «Error interno del servidor.» con
  `INTERNAL_SERVER_ERROR`: Apollo usa el código `OPERATION_RESOLUTION_FAILURE`, que la lista blanca de
  la 001 no contempla.
- **CA-6**: **Dado** el código de `src/graphql/servidor.ts`, **cuando** lo revisa el checklist,
  **entonces** `allowBatchedHttpRequests: false` está escrito explícitamente (control `GQL-05`).

### Historia 2 · Las peticiones normales siguen funcionando (Prioridad: P1)

- **CA-7**: **Dado** un objeto JSON con una operación, **cuando** se envía, **entonces** se ejecuta
  normalmente (regresión de CA-1 de la 001).

## Requisitos *(obligatorio)*

- **FR-001**: El servidor MUST configurarse con `allowBatchedHttpRequests: false` de forma explícita.
- **FR-002**: El rechazo MUST ocurrir antes de ejecutar cualquier operación del arreglo.
- **FR-003**: Los mensajes MUST estar en castellano.
- **FR-004**: `formatError` MUST tratar `OPERATION_RESOLUTION_FAILURE` de Apollo como error del
  cliente (`BAD_REQUEST`), no como error interno.

## Contrato

Sin cambios en el SDL.

## Casos de error

| Situación | HTTP | `extensions.code` | Mensaje | CA |
|---|---|---|---|---|
| Cuerpo con arreglo de operaciones | 400 | `BAD_REQUEST` | «No se permite enviar varias operaciones en una misma petición.» | CA-1 a CA-3 |
| Varias operaciones sin `operationName` | 400 | `BAD_REQUEST` | «La petición tiene varias operaciones: indicá cuál ejecutar con operationName.» | CA-5 |

## Riesgos de seguridad

- **Falla 29**: con batching, 1 petición = N operaciones; un rate limit por petición (o por IP)
  cuenta 1 en lugar de N, y el costo total no tiene tope.
- **Relación con la 012**: los alias permiten algo parecido dentro de una sola operación; la 012 los
  limita y la 008 cuenta cada `login`.
- **Alternativa descartada**: permitir hasta 5 operaciones por petición. Ninguna pantalla lo necesita
  y deshabilitarlo es más simple de verificar.

- **Error de la 001 detectado al escribir esta spec**: la lista blanca de `formatError` no incluía
  `OPERATION_RESOLUTION_FAILURE`, así que un error del cliente se registraba y respondía como error
  interno. No expone datos, pero confunde al cliente y llena el log. Se anota en `USO-DE-IA.md`.

## Criterios de éxito

- **SC-001**: 0 operaciones ejecutadas desde un cuerpo con arreglo.
- **SC-002**: `SEGURIDAD-GRAPHQL.md` documenta la falla 29.

## Supuestos

- El front (019) envía siempre un objeto con una operación desde `consultar()`.
