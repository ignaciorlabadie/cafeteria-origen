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

### CA-6 — Rechazo por HTTP (integración)

- **Dado** la app en `NODE_ENV=test` y Supertest contra `POST /graphql`.
- **Cuando** se envía un body en arreglo con dos `crearPedido` y `Content-Type: application/json`.
- **Entonces** la respuesta no ejecuta ninguna de las operaciones del lote (la cantidad de pedidos
  en la base no cambia) y devuelve `BAD_USER_INPUT` con el mensaje
  `No se permiten operaciones por lote.`
- **Y** una operación simple sigue funcionando después del rechazo.
- **Y** es el test de batching que el PDF ubica en el nivel de integración HTTP.

### CA-7 — Falla observada antes de corregir

- **Dado** una rama local con `allowBatchedHttpRequests: true` y sin el middleware.
- **Cuando** se envía un arreglo de operaciones.
- **Entonces** se observa que todas se ejecutan en un solo POST, y la evidencia se anota en
  `SEGURIDAD-GRAPHQL.md`.
- **Nota:** en Apollo Server 4 `allowBatchedHttpRequests` ya es `false` por defecto; igual se fija
  explícitamente para que el control estático (CA-5) lo pueda verificar y para que un cambio de
  versión no lo reabra.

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

- En Apollo 4 el default ya es `false`, pero se fija explícitamente: no depender de defaults que
  cambian entre versiones mayores.
- Un arreglo vacío o con una sola operación no debe confundir la validación.
- El rechazo no debe reflejar el body.

## 6. Autorización

No cambia. Cada operación simple conserva su control de rol.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Montar el middleware que rechaza arreglos antes de Apollo.
2. Fijar `allowBatchedHttpRequests: false` como segunda barrera.
3. Agregar GQL-05.
4. Tests de CA-1 a CA-6, incluido el de integración HTTP, y la observación de CA-7.

## 8. Fuera de alcance

- Batching limitado a 5 (alternativa descartada).
- Persisted queries.

## 9. Decisiones y preguntas resueltas

- Se deshabilita el batching por completo.
