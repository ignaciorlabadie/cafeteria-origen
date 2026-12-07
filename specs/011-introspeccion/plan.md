# Plan de implementación: 011 · Introspección y landing page (falla 25)

**Rama**: `feature/011-introspeccion` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

En `crearServidorGraphQL()`, configurar `introspection: !esProduccion` y agregar
`ApolloServerPluginLandingPageDisabled()` en producción. Exponer una función para montar el servidor
en una app Express de prueba, para verificar la landing page por HTTP con entorno de producción.

## Estructura

```text
src/graphql/servidor.ts                  # CAMBIA: introspection, plugins, crearMiddlewareGraphQL()
scripts/check-security.ts                # CAMBIA: control GQL-01
package.json                             # CAMBIA: test:seguridad incluye el test nuevo
tests/graphql/seguridad-introspeccion.test.ts  # NUEVO: CA-1 a CA-5
```

## Decisiones

**D1 · Configuración.**

```ts
const esProduccion = entorno === 'production';
new ApolloServer<Contexto>({
  // ...
  introspection: !esProduccion,
  plugins: esProduccion ? [ApolloServerPluginLandingPageDisabled()] : [],
});
```

`ApolloServerPluginLandingPageDisabled` viene de `@apollo/server/plugin/disabled` (sin dependencias
nuevas).

**D2 · Prueba por HTTP (CA-4).** `crearMiddlewareGraphQL(opciones)` hace `start()` y devuelve el
middleware de `expressMiddleware`; `iniciarGraphQL()` pasa a usarla. El test monta
`express().use(express.json(), await crearMiddlewareGraphQL({ entorno: 'production' }))` y hace el
`GET` con Supertest. Es la única forma de probar producción sin cambiar `NODE_ENV` de todo el
proceso de Vitest.

**D3 · CA-1 a CA-3 y CA-5** con `crearEjecutor({ entorno })` del arnés (001).

**D4 · Control GQL-01** (tipo `presente`, archivo `src/graphql/servidor.ts`, patrón
`/introspection:\s*!esProduccion/` y otro control con `/ApolloServerPluginLandingPageDisabled/`).
El checklist pasa a tener dos controles más.

## Verificación

`npm run test:seguridad`, `npm run check:security`. A mano:
`docker compose run --rm -e NODE_ENV=production -p 8081:3000 app` y repetir las dos mediciones de la
spec contra el puerto 8081.
