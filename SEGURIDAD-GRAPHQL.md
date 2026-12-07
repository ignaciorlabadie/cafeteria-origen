# Seguridad GraphQL — fallas 25 a 32

Para cada falla nueva: qué es, cómo se observó en la app, cómo se corrigió, qué test la cubre y qué
cambiaría en un proyecto real. Las 24 fallas del TP4 siguen documentadas en `VULNERABILIDADES.md` y
cubiertas por `npm run test:seguridad`.

| Falla | Spec | Estado |
|---|---|---|
| 25 · Introspección abierta | [011](specs/011-introspeccion/spec.md) | ✅ Corregida |
| 26 · Abuso de alias | 012 | ⬜ |
| 27 · Consultas profundas | [013](specs/013-profundidad/spec.md) | ⬜ |
| 28 · Consultas costosas | 014 | ⬜ |
| 29 · Batching sin límite | [015](specs/015-batching/spec.md) | ⬜ |
| 30 · Autorización por campo | 016 | ⬜ |
| 31 · Sugerencias que filtran el esquema | [017](specs/017-sugerencias/spec.md) | ⬜ |
| 32 · Cuerpo sin límite | [018](specs/018-tamano/spec.md) | ⬜ |

---

## Falla 25 · Introspección abierta

**Qué es.** GraphQL permite pedirle al servidor la descripción de su propio esquema (`__schema`,
`__type`). Es útil para desarrollar, pero en producción le entrega a un atacante el mapa completo de
la API: todas las operaciones (también las de administración, como `cambiarRol` o `probarConexion`),
sus argumentos y sus tipos, sin tener que adivinar nada.

**Cómo se observó** (07/12, app en Docker):

- `query M { __schema { types { name } } }` respondía 200 con todos los tipos del esquema.
- `GET /graphql` con `Accept: text/html` servía la landing page de Apollo, que carga JavaScript de
  `apollo-server-landing-page.cdn.apollographql.com` y `embeddable-sandbox.cdn.apollographql.com`.
- La configuración dependía del valor por defecto de Apollo, que mira el `NODE_ENV` del proceso: no
  había una decisión explícita en el código, y en los tests no se podía comprobar el comportamiento
  de producción.

**Cómo se corrigió** (`src/graphql/servidor.ts`):

```ts
const esProduccion = entorno === 'production';
// ...
introspection: !esProduccion,
plugins: esProduccion ? [ApolloServerPluginLandingPageDisabled()] : [],
```

El entorno se recibe como opción de `crearServidorGraphQL()`, igual que para `resetear`/`sembrar`.
`__typename` sigue permitido porque no describe el esquema y lo usan los clientes.

**Verificación en producción** (contenedor con `NODE_ENV=production`, 07/12):

- `__schema` → `GRAPHQL_VALIDATION_FAILED`, sin datos.
- `GET /graphql` con `Accept: text/html` → HTTP 400, sin HTML de Apollo.
- `query T { __typename }` → `{"data":{"__typename":"Query"}}`.

**Tests.** `tests/graphql/seguridad-introspeccion.test.ts` (en `npm run test:seguridad`): CA-1 a CA-5.
Controles `GQL-01` y `GQL-02` en `npm run check:security`.

**Reflexión para un proyecto real.**

- Cerrar la introspección **no** oculta el esquema por completo: las sugerencias «Did you mean…?»
  permiten reconstruirlo campo por campo. Por eso va junto con la falla 31 (spec 017). Además, el
  propio front publica las operaciones que usa.
- La seguridad no puede depender de que el esquema sea secreto: cada operación sensible controla
  rol en su resolver (fallas 18–19 y 30).
- En un proyecto con clientes conocidos convendría ir más lejos con **operaciones persistidas**: el
  servidor solo acepta consultas registradas de antemano, por su hash, y rechaza cualquier otra.
- El mensaje de Apollo en producción todavía menciona cómo habilitar la introspección; la spec 017 lo
  reemplaza por un mensaje genérico.
