# Especificación: 015 — Batching deshabilitado (falla 29)

**Rama**: `feature/015-batching`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 29 — Batching sin límite
**Depende de**: 001 (servidor)

## 1. Contexto

Un arreglo de 500 operaciones en un solo `POST` multiplica el trabajo por request y puede esquivar
límites pensados por operación. La decisión del equipo es **deshabilitar el batching**: un body en
arreglo se rechaza.

## 2. Criterios de aceptación

### CA-1 — Arreglo rechazado

- **Dado** un `POST /graphql` con un body que es un arreglo de operaciones.
- **Cuando** se envía.
- **Entonces** se rechaza con un error GraphQL `BAD_USER_INPUT` y mensaje
  `No se permiten operaciones por lote.`, y no se ejecuta ninguna operación.
- **Y** el rechazo lo produce un middleware de Express montado **antes** de Apollo, porque
  `allowBatchedHttpRequests: false` por sí solo devuelve un 400 de petición sin arreglo `errors`.
- **Y** `allowBatchedHttpRequests: false` queda como segunda barrera.

### CA-2 — Operación simple

- **Dado** un body con una sola operación.
- **Cuando** se envía.
- **Entonces** funciona normalmente.

### CA-3 — CSRF sigue aplicando

- **Dado** un body en arreglo sin `Content-Type: application/json`.
- **Cuando** se envía.
- **Entonces** el rechazo es por CSRF/validación y no se ejecuta nada.

### CA-4 — Error sanitizado

- **Dado** un batching rechazado.
- **Cuando** se inspecciona la respuesta.
- **Entonces** no hay stack ni detalles internos.

### CA-5 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-05.
- **Entonces** falla si `allowBatchedHttpRequests` no está en `false` o si falta el middleware que
  rechaza los bodies en arreglo antes de Apollo.

### CA-6 — E2E del rechazo

- **Dado** la app real levantada con Playwright en `NODE_ENV=test` y la base reiniciada y sembrada.
- **Cuando** se envía un body en arreglo a `/graphql` con `Content-Type: application/json`.
- **Entonces** la respuesta no ejecuta ninguna de las operaciones del lote y devuelve
  `BAD_USER_INPUT` con el mensaje `No se permiten operaciones por lote.`
- **Y** una operación simple sigue funcionando después del rechazo.

## 3. Contrato SDL

No cambia.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Body en arreglo | `BAD_USER_INPUT` | `No se permiten operaciones por lote.` |

## 5. Diseño

### Servidor

- `new ApolloServer({ ..., allowBatchedHttpRequests: false })` como segunda barrera.
- Middleware Express montado antes de `expressMiddleware(apollo)`:
  ```ts
  app.use('/graphql', (req, res, next) => {
    if (Array.isArray(req.body)) {
      return res.status(400).json({
        errors: [{
          message: 'No se permiten operaciones por lote.',
          extensions: { code: 'BAD_USER_INPUT' },
        }],
      });
    }
    next();
  });
  ```
- El middleware corre después de `express.json()` y antes de Apollo, para que el body ya esté
  parseado. No refleja el contenido del arreglo.
- Con batching deshabilitado, Apollo responde además con un 400 de petición si algo sortea el
  middleware; ese caso se documenta como defensa en profundidad.
- El límite de body de 018 se aplica antes, así que un arreglo gigante se corta por tamaño.

### Riesgos de seguridad

- `allowBatchedHttpRequests: true` por defecto en algunas versiones: fijarlo explícitamente.
- Un arreglo vacío o con una sola operación no debe confundir la validación.
- El rechazo no debe reflejar el body.

## 6. Autorización

No cambia. Cada operación simple conserva su control de rol.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Montar el middleware que rechaza arreglos antes de Apollo.
2. Fijar `allowBatchedHttpRequests: false` como segunda barrera.
3. Agregar GQL-05.
4. Tests de CA-1 a CA-6, incluido el E2E.

## 8. Fuera de alcance

- Batching limitado a 5 (alternativa descartada).
- Persisted queries.

## 9. Decisiones y preguntas resueltas

- Se deshabilita el batching por completo.
