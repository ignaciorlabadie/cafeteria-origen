# Plan de implementación: 015 · Batching deshabilitado (falla 29)

**Rama**: `feature/015-batching` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Escribir `allowBatchedHttpRequests: false` en la configuración, traducir el mensaje en `formatError`
y cubrirlo con tests HTTP y un control del checklist.

## Estructura

```text
src/graphql/servidor.ts                    # CAMBIA: allowBatchedHttpRequests: false
src/graphql/seguridad.ts                   # CAMBIA: traducción del mensaje (tabla TRADUCCIONES de la 013)
scripts/check-security.ts                  # CAMBIA: control GQL-05
package.json                               # CAMBIA: test:seguridad
tests/graphql/seguridad-batching.test.ts   # NUEVO: CA-1 a CA-7 (Supertest sobre app)
```

## Decisiones

**D1 · Configuración explícita.** Aunque hoy es el valor por defecto, se escribe en el código para
que un cambio de versión o de configuración no lo habilite sin que falle el checklist (CA-6).

**D2 · Mensaje.** El error lo lanza `httpBatching.js` de Apollo como `BadRequestError` y pasa por
`ApolloServer.errorResponse()`, que aplica `formatError` (verificado en
`node_modules/@apollo/server/dist/cjs/ApolloServer.js`). En `formatError`, el mensaje exacto
`Operation batching disabled.` se traduce con la tabla `TRADUCCIONES` (si la 013 todavía no está
mergeada, esta spec crea la tabla).

**D2b · `OPERATION_RESOLUTION_FAILURE` (CA-5).** En `formatError`, ese código se convierte en
`BAD_REQUEST` con el mensaje de la spec, antes de la lista blanca. No se agrega el código de Apollo a
la lista blanca porque `AGENTS.md` fija los códigos que ve el cliente.

**D3 · CA-2.** Requiere `crearPedido` (004). Si la 004 no está mergeada, el test usa 10 mutaciones
`logout` y verifica que la respuesta no tiene `data`; el conteo de pedidos se activa con la 004
(`test.todo` con comentario). No se modifica el criterio.

**D4 · Tests HTTP.** Supertest sobre `app` con `Content-Type: application/json` y el cuerpo como
string JSON (Supertest serializa arreglos tal cual).

## Verificación

`npm run test:seguridad`, `check:security`; a mano, el `curl` de la sección *Situación actual*.
