# Especificación: 017 — Sugerencias desactivadas en producción (falla 31)

**Rama**: `feature/017-sugerencias`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 31 — Mensajes que filtran el esquema
**Depende de**: 001 (errores y `formatError`), 011 (introspección)

## 1. Contexto

GraphQL sugiere campos parecidos: “Did you mean `cambiarRol`?”. En producción esa sugerencia revela
operaciones que el usuario no debería conocer. Se apagan las sugerencias y se sanitizan los
mensajes de validación, además de mantener la introspección cerrada (011).

## 2. Criterios de aceptación

### CA-1 — Sin sugerencias

- **Dado** `NODE_ENV=production`.
- **Cuando** se consulta un campo inexistente como `cambiarRlo` o un enum inexistente.
- **Entonces** el mensaje **no** contiene “Did you mean”, “Quisiste decir” ni la lista de
  alternativas.
- **Y** devuelve `BAD_USER_INPUT` genérico.

### CA-2 — En desarrollo sí sugiere

- **Dado** `NODE_ENV=development`.
- **Cuando** se consulta el mismo campo inexistente.
- **Entonces** la sugerencia sigue disponible para el desarrollador.

### CA-3 — Sin stack ni exception

- **Dado** cualquier error en producción.
- **Cuando** se inspecciona la respuesta.
- **Entonces** no hay `extensions.exception`, `stacktrace`, SQL ni rutas del servidor.

### CA-4 — Mensaje de validación genérico

- **Dado** un documento inválido en producción.
- **Cuando** se inspecciona `errors[0].message`.
- **Entonces** es un mensaje fijo (`No se puede consultar el campo indicado.`) y no repite la
  entrada del usuario.

### CA-5 — No filtra el esquema por otra vía

- **Dado** producción con la introspección cerrada.
- **Cuando** se intentan errores de validación, alias y campos inexistentes.
- **Entonces** ninguna respuesta enumera tipos ni operaciones.

### CA-6 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-07.
- **Entonces** falla si `formatError` (en `src/graphql/seguridad.ts`) no sanitiza los mensajes de
  validación en producción, o si `hideSchemaDetailsFromClientErrors` no está activo en producción
  (si la versión instalada de Apollo la ofrece; ver diseño).

## 3. Contrato SDL

No cambia.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Campo inexistente en producción | `BAD_USER_INPUT` | `No se puede consultar el campo indicado.` |
| Enum inexistente en producción | `BAD_USER_INPUT` | `Valor no válido.` |
| Desarrollo | `BAD_USER_INPUT` | Mensaje original con sugerencias |

## 5. Diseño

### Errores

- Primera barrera: si la versión instalada de `@apollo/server` (4.13.0 en `package.json`) ofrece
  la opción `hideSchemaDetailsFromClientErrors`, se activa con `entorno === 'production'`. Esa
  opción quita las sugerencias "Did you mean" de los errores de validación. Antes de implementar se
  verifica en la documentación o en los tipos de la versión instalada; si no existe, se usa solo la
  segunda barrera.
- Segunda barrera, siempre: `crearFormatError(entorno)` de 001 (opción `formatError` de Apollo
  Server 4):
  - si `entorno === 'production'` y el código original es `GRAPHQL_VALIDATION_FAILED` (o
    `BAD_USER_INPUT` por un enum o argumento inválido), reemplaza el mensaje por un texto fijo;
  - no toca los errores con `TOO_MANY_REQUESTS` de las reglas de 012–014;
  - elimina `extensions.exception` y `stacktrace`;
  - conserva `path` y `extensions.code`;
  - nunca incluye el documento ni los argumentos.
- `formatError` no oculta los mensajes de los errores de dominio: esos ya traen su código y un
  texto apto para el cliente.

### Falla observada antes de corregir

- En una rama local, con el entorno en `production` y sin sanitizar, se envía `cambiarRlo` y se
  observa la sugerencia `Did you mean "cambiarRol"?`. La evidencia se anota en
  `SEGURIDAD-GRAPHQL.md`.

### Riesgos de seguridad

- El mensaje original de GraphQL incluye el nombre del campo y la sugerencia.
- La sanitización debe aplicarse también a errores de enum y de argumentos.
- Un mensaje fijo para todos los errores de validación evita enumerar campos.
- No confundir con 011: introspección cerrada no impide las sugerencias en errores.

## 6. Autorización

No cambia.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Sanitizar mensajes de validación en producción.
2. Quitar `extensions.exception`.
3. GQL-07.
4. Tests de CA-1 a CA-6.

## 8. Fuera de alcance

- Cambiar el comportamiento en desarrollo.
- Ocultar los códigos de error de dominio.
- Un esquema público separado.

## 9. Decisiones y preguntas resueltas

- En producción el mensaje de validación es genérico.
- La sugerencia se conserva en desarrollo y test para no complicar el trabajo diario.
