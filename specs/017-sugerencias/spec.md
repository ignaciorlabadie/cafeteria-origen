# Especificación: 017 · Sin sugerencias en producción y sin reflejar la entrada (falla 31)

**Rama**: `feature/017-sugerencias`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Depende de**: 001 (`formatError`). Respeta las traducciones de la 013 y la 015.

**Entrada**: los mensajes de validación de GraphQL sugieren nombres de campos parecidos («Did you
mean…?») y repiten los valores inválidos que mandó el cliente, incluido HTML. En producción las
sugerencias permiten reconstruir el esquema aunque la introspección esté cerrada (011). En cualquier
entorno, repetir la entrada contradice la regla del TP4 de no reflejarla (fallas 5–7).

## Situación actual (medida el 07/12 contra la app en Docker)

| Petición | Respuesta |
|---|---|
| `query { productoz }` | `GRAPHQL_VALIDATION_FAILED`: «Cannot query field "productoz" on type "Query". Did you mean "producto" or "productos"?» |
| `crearResena(texto: "x", puntaje: "<img src=x onerror=alert(1)>")` | `GRAPHQL_VALIDATION_FAILED`: «Int cannot represent non-integer value: "<img src=x onerror=alert(1)>"» |
| Variable `$f` con `{ "tipo": "<b>X</b>" }` | HTTP 200, `BAD_USER_INPUT`: «Variable "$f" got invalid value "<b>X</b>" at "f.tipo"; Value "<b>X</b>" does not exist in "TipoProducto" enum.» |
| `query { productos { id ` (incompleta) | `GRAPHQL_PARSE_FAILED`: «Syntax Error: Expected Name, found <EOF>.» |

Todos los mensajes están en inglés.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · En producción los errores de la consulta no revelan el esquema (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** el servidor en producción, **cuando** se pide `query Q { productoz }`,
  **entonces** responde `GRAPHQL_VALIDATION_FAILED` con el mensaje «La consulta no es válida.», y la
  respuesta no contiene «Did you mean», `producto` ni `productos`.
- **CA-2**: **Dado** producción, **cuando** se pide un campo mal escrito en un tipo anidado
  (`productos { nombr }`) o un argumento mal escrito (`productos(filtr: {})`), **entonces** responde
  lo mismo que CA-1, sin nombres del esquema.
- **CA-3**: **Dado** producción, **cuando** se envía una consulta con error de sintaxis, **entonces**
  responde `GRAPHQL_PARSE_FAILED` con «La consulta no es válida.».
- **CA-4**: **Dado** producción, **cuando** la introspección está cerrada (011) y se pide
  `__schema`, **entonces** el mensaje también es «La consulta no es válida.» (no menciona Apollo ni
  cómo habilitarla).
- **CA-5**: **Dado** producción, **cuando** el error viene de una regla propia (profundidad de la
  013, batching y `operationName` de la 015), **entonces** se mantiene su mensaje en castellano.

### Historia 2 · Ningún entorno repite la entrada del usuario (Prioridad: P1)

**Criterios de aceptación**:

- **CA-6**: **Dado** cualquier entorno, **cuando** una variable tiene un valor inválido
  (`{ "tipo": "<b>X</b>" }` para `TipoProducto`), **entonces** responde `BAD_USER_INPUT` con «El
  valor de una variable no es válido.» y la respuesta no contiene `<b>` ni el valor enviado.
- **CA-7**: **Dado** cualquier entorno, **cuando** un argumento escrito en la consulta tiene un valor
  del tipo equivocado (`puntaje: "<img src=x onerror=alert(1)>"`), **entonces** responde
  `GRAPHQL_VALIDATION_FAILED` con «Un argumento tiene un valor inválido.» y la respuesta no contiene
  `<img`.
- **CA-8**: **Dado** un error `BAD_USER_INPUT` lanzado por un resolver (con `path`, por ejemplo
  «El pedido debe tener entre 1 y 20 productos.»), **cuando** se formatea, **entonces** conserva su
  mensaje: solo se reemplazan los errores de coerción de Apollo, que no tienen `path`.

### Historia 3 · En desarrollo se sigue pudiendo depurar (Prioridad: P3)

- **CA-9**: **Dado** desarrollo o test, **cuando** se pide `query Q { productoz }`, **entonces** el
  mensaje conserva la sugerencia «Did you mean…» (ayuda a quien desarrolla; el riesgo es solo en
  producción).

## Requisitos *(obligatorio)*

- **FR-001**: En producción, todo error `GRAPHQL_VALIDATION_FAILED` o `GRAPHQL_PARSE_FAILED` MUST
  responder «La consulta no es válida.», salvo los mensajes propios en castellano (013, 015 y las
  reglas que agreguen la 012 y la 014).
- **FR-002**: En todos los entornos, los errores de coerción de variables (`BAD_USER_INPUT` sin
  `path`) MUST responder «El valor de una variable no es válido.».
- **FR-003**: En todos los entornos, los errores de validación de valores literales MUST responder
  «Un argumento tiene un valor inválido.».
- **FR-004**: `formatError` MUST conocer el entorno sin leer `process.env` en cada error: se crea con
  `crearFormatError(entorno)` en `crearServidorGraphQL()`.
- **FR-005**: Los tests existentes de `formatError` (001, CA-11 a CA-13) MUST seguir en verde sin
  modificarse.

## Contrato

Sin cambios en el SDL.

## Casos de error

| Situación | Entorno | `extensions.code` | Mensaje | CA |
|---|---|---|---|---|
| Campo, argumento o tipo inexistente | producción | `GRAPHQL_VALIDATION_FAILED` | «La consulta no es válida.» | CA-1, CA-2, CA-4 |
| Error de sintaxis | producción | `GRAPHQL_PARSE_FAILED` | «La consulta no es válida.» | CA-3 |
| Variable con valor inválido | todos | `BAD_USER_INPUT` | «El valor de una variable no es válido.» | CA-6 |
| Literal con valor inválido | todos | `GRAPHQL_VALIDATION_FAILED` | «Un argumento tiene un valor inválido.» | CA-7 |

## Riesgos de seguridad

- **Falla 31**: las sugerencias permiten descubrir campos ocultos por prueba y error (por ejemplo,
  probar `usuario` y recibir «Did you mean "usuarios"?»), aunque la 011 cierre la introspección.
- **Fallas 5–7 (XSS reflejado)**: los mensajes de coerción repiten HTML del cliente. El front lo
  muestra con `textContent` (019), así que hoy no se ejecuta, pero un cliente distinto que use
  `innerHTML` quedaría expuesto. Se corrige en el servidor (defensa en profundidad).
- **Costo**: en producción los mensajes genéricos dificultan depurar; el detalle no se registra
  porque son errores del cliente, no del servidor.

## Criterios de éxito

- **SC-001**: 0 respuestas en producción con «Did you mean».
- **SC-002**: 0 respuestas, en cualquier entorno, que contengan el valor inválido enviado.
- **SC-003**: Se cierra el pendiente de `USO-DE-IA.md` «Mensajes que reflejan la entrada».

## Supuestos

- Se distinguen los errores de coerción de Apollo de los propios porque los propios se lanzan dentro
  de un resolver y siempre tienen `path` (CA-8).
