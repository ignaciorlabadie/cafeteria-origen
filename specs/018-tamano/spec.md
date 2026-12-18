# Especificación: 018 · Tamaño máximo del cuerpo en /graphql (falla 32)

**Rama**: `feature/018-tamano`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Depende de**: 001.

**Entrada**: `/graphql` acepta hoy cuerpos de hasta 1 MB (el límite global de `express.json` del
TP4). Un documento o unas variables enormes cuestan parseo, validación y memoria antes de que actúe
cualquier otro límite. Se baja a 100 KB solo para `/graphql`, con una respuesta en formato GraphQL.

## Situación actual (medida el 07/12 contra la app en Docker)

| Cuerpo enviado a `POST /graphql` | Respuesta |
|---|---|
| 150 KB (variable de 150 000 caracteres) | HTTP 200, se ejecuta |
| 1,2 MB | HTTP 413, `{"error":"request entity too large"}`: formato REST y en inglés |

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Un cuerpo demasiado grande no llega a Apollo (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** un `POST /graphql` de 150 KB, **cuando** llega, **entonces** responde HTTP 413
  con `{ "errors": [{ "message": "La petición supera el tamaño máximo permitido (100 KB).",
  "extensions": { "code": "BAD_REQUEST" } }] }` y no ejecuta la operación.
- **CA-2**: **Dado** un cuerpo de 2 MB, **cuando** llega, **entonces** responde lo mismo que en CA-1
  (antes daba un 413 con formato REST y en inglés).
- **CA-3**: **Dado** un cuerpo grande enviado sin `Content-Length` (transferencia por partes),
  **cuando** llega, **entonces** también se corta en 100 KB con la misma respuesta.
- **CA-4**: **Dado** un cuerpo grande con sesión y sin token anti-CSRF, **cuando** llega,
  **entonces** responde 413 o 403, nunca 200: ninguno de los dos controles se saltea.

### Historia 2 · Las peticiones normales y el resto de la app no cambian (Prioridad: P1)

**Criterios de aceptación**:

- **CA-5**: **Dado** un `POST /graphql` de 90 KB, **cuando** llega, **entonces** se ejecuta
  normalmente.
- **CA-6**: **Dado** la subida de imágenes del panel (`/api/admin/subir-archivo`, límite propio de
  8 MB) y las rutas REST (1 MB), **cuando** se usan, **entonces** mantienen sus límites actuales (los
  tests del TP4 siguen en verde).
- **CA-7**: **Dado** el código de `src/app.ts`, **cuando** lo revisa el checklist, **entonces** existe
  el límite de `100kb` para `/graphql` (control `GQL-07`).

## Requisitos *(obligatorio)*

- **FR-001**: `/graphql` MUST tener un parser JSON propio con `limit: '100kb'`, registrado antes del
  parser global.
- **FR-002**: Si el cuerpo supera el límite, `/graphql` MUST responder 413 con el formato de errores
  de GraphQL, código `BAD_REQUEST` y mensaje en castellano, sin llegar a Apollo.
- **FR-003**: Los límites del resto de la app MUST quedar igual.

## Contrato

Sin cambios en el SDL.

## Casos de error

| Situación | HTTP | `extensions.code` | Mensaje | CA |
|---|---|---|---|---|
| Cuerpo de más de 100 KB | 413 | `BAD_REQUEST` | «La petición supera el tamaño máximo permitido (100 KB).» | CA-1 a CA-3 |

## Riesgos de seguridad

- **Falla 32 (DoS por tamaño)**: el parseo y la validación de un documento enorme consumen CPU y
  memoria antes que los límites de profundidad (013) o costo (014).
- **Orden de los middlewares**: si el parser global (1 MB) se ejecuta antes, el límite de 100 KB no
  tendría efecto, porque el cuerpo ya estaría leído. Por eso el parser de `/graphql` se registra
  primero (FR-001) y CA-1 lo verifica.
- **Peticiones GET**: el tamaño de la URL lo limita Node (16 KB de cabeceras por defecto); con GET no
  se ejecutan mutaciones (001).

## Criterios de éxito

- **SC-001**: 0 operaciones ejecutadas con cuerpos de más de 100 KB.
- **SC-002**: `SEGURIDAD-GRAPHQL.md` documenta la falla 32.

## Supuestos

- 100 KB es el valor que fija el enunciado. La operación más grande del front (un pedido de 20 ítems)
  ocupa menos de 2 KB.
