# Especificación: 017 — Sugerencias desactivadas en producción (falla 31)

**Rama**: `feature/017-sugerencias`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 31 — Mensajes que filtran el esquema
**Depende de**: 001 (errores), 011 (introspección)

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
- **Entonces** falla si el plugin de formateo (`requestDidStart` → `willSendResponse`) no sanitiza
  los mensajes de validación en producción. En Apollo 4 no existe la opción `formatError`.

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

- `formatearError(error, entorno)`, invocado desde el plugin de Apollo 4
  (`requestDidStart` → `willSendResponse`):
  - si `entorno === 'production'` y el código es `GRAPHQL_VALIDATION_FAILED`, reemplaza el mensaje
    por un texto fijo;
  - elimina `extensions.exception`;
  - conserva `path` y `extensions.code`;
  - nunca incluye el documento ni los argumentos.
- No se usa el plugin para ocultar errores de dominio: esos ya traen su código.
- El plugin se registra en `new ApolloServer({ plugins: [formateoDeErrores(entorno)] })`; no existe
  la opción `formatError` en Apollo Server 4.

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
