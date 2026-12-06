# Especificación: 011 — Introspección cerrada en producción (falla 25)

**Rama**: `feature/011-introspeccion`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 25 — Introspección abierta en producción
**Depende de**: 001 (servidor y fábrica de app)

## 1. Contexto

Con la introspección abierta, cualquiera descarga el esquema completo, incluidas las operaciones de
administración. En producción hay que apagarla, no servir Sandbox ni Playground y no publicar el
SDL. En desarrollo y test tiene que seguir funcionando para que `npm run codegen` y las pruebas
puedan leer el esquema.

## 2. Criterios de aceptación

### CA-1 — Introspección apagada en producción

- **Dado** una app creada con `NODE_ENV=production`.
- **Cuando** se ejecuta `query { __schema { types { name } } }`.
- **Entonces** la respuesta trae un error de validación con `BAD_USER_INPUT` y no incluye el
  esquema.

### CA-2 — Introspección disponible en desarrollo y test

- **Dado** una app con `NODE_ENV=development` o `test`.
- **Cuando** se ejecuta la misma consulta.
- **Entonces** devuelve el esquema y `codegen` puede regenerar tipos.

### CA-3 — Sin Sandbox ni Playground

- **Dado** una app en producción.
- **Cuando** se hace `GET /graphql` con `Accept: text/html`.
- **Entonces** no se sirve ninguna landing de Apollo (ni la de producción ni Sandbox ni
  Playground): la respuesta no es HTML.
- **Y** no existe una ruta que devuelva `schema.graphql`.

### CA-4 — Error sanitizado

- **Dado** un intento de introspección rechazado.
- **Cuando** se inspecciona la respuesta.
- **Entonces** no hay stack, SQL, ni nombres de tipos internos.

### CA-5 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa el control GQL-01.
- **Entonces** falla si `introspection` no está atado a `NODE_ENV` o si se registra una landing
  distinta de `ApolloServerPluginLandingPageDisabled`.

### CA-6 — Falla observada antes de corregir

- **Dado** una rama local con `introspection: true` fijo y sin el plugin de landing deshabilitada.
- **Cuando** se envía `__schema` con la app en `NODE_ENV=production`.
- **Entonces** se observa el esquema completo, incluidas `cambiarRol` y `probarConexion`, y se
  registra la evidencia en `SEGURIDAD-GRAPHQL.md` ("cómo se observó").
- **Nota:** Apollo 4 ya apaga la introspección por defecto cuando `process.env.NODE_ENV` es
  `production`, pero `crearApp(entorno)` recibe el entorno por parámetro: el valor se fija
  **explícitamente** con `entorno` para no depender del default ni de la variable del proceso.

## 3. Contrato SDL

No cambia.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Introspección en producción | `BAD_USER_INPUT` | Mensaje de validación sanitizado |
| Introspección en dev/test | — | Respuesta normal |

## 5. Diseño

### Servidor

- `crearServidorGraphQL({ entorno })` pasa `introspection: entorno !== 'production'`.
- `includeStacktraceInErrorResponses: false` en todos los entornos.
- En producción se registra **`ApolloServerPluginLandingPageDisabled()`**. No alcanza con "no
  registrar" una landing: si no hay ninguna, Apollo 4 instala la suya por defecto (la de producción
  o Sandbox en desarrollo).

### App

- `crearApp(entorno)` permite instanciar producción en tests.
- No se expone `/graphql/schema` ni similar.

### Control estático

- `GQL-01` en `check-security.ts`: busca `introspection:` y verifica que dependa del entorno;
  falla si aparece `ApolloServerPluginLandingPageLocalDefault`,
  `ApolloServerPluginLandingPageProductionDefault` o una landing de Playground, y exige que
  `ApolloServerPluginLandingPageDisabled` esté registrado.

### Riesgos de seguridad

- Apagar solo la landing no apaga la introspección.
- Apagarla en todos los entornos rompe codegen; debe ser condicional.
- El mensaje de validación no debe listar los tipos del esquema.

## 6. Autorización

No cambia. La introspección se bloquea a nivel de servidor, no por rol.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Observar la falla en una rama local (CA-6) y anotar la evidencia.
2. Atar `introspection` al entorno.
3. Registrar `ApolloServerPluginLandingPageDisabled` en producción.
4. Agregar GQL-01.
5. Tests de CA-1 a CA-5.

## 8. Fuera de alcance

- Persisted queries.
- APQ (Automatic Persisted Queries).
- Documentación pública del esquema fuera del README.

## 9. Decisiones y preguntas resueltas

- Se usa `introspection: false` en producción, no un plugin que la filtre.
- El SDL vive en el repo para codegen, pero no se sirve por HTTP.
