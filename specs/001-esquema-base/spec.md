# Especificación: 001 — Esquema base y endpoint GraphQL

**Rama**: `feature/001-esquema-base`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 1 — Un único endpoint
**Depende de**: Fase 0 (infraestructura, PGlite, Vitest, Spec-Kit)

## 1. Contexto

Hoy toda la API vive en rutas REST (`src/routes/*.routes.ts`). Esta spec monta Apollo Server 4
sobre el Express existente en `POST /graphql`, define el contexto que lee la sesión del TP4,
centraliza el formato de errores con `extensions.code` y deja el proyecto listo para que cada
funcionalidad agregue su fragmento de SDL y sus resolvers.

No implementa las diez funcionalidades: solo el contrato base, `yo` (que depende únicamente del
contexto) y las piezas de infraestructura. Las rutas REST se mantienen temporalmente para no
romper los tests del TP4; su retiro se hace en 019, cuando el front y la batería de seguridad ya
están migrados.

## 2. Criterios de aceptación

### CA-1 — Endpoint único

- **Dado** un servidor en `NODE_ENV=test` o `development`.
- **Cuando** se envía `POST /graphql` con una operación nombrada y `Content-Type: application/json`.
- **Entonces** responde HTTP 200 con `data` y sin errores.

### CA-2 — Mutaciones solo por POST

- **Dado** el esquema de test, que expone una mutación.
- **Cuando** se envía esa mutación por `GET /graphql`.
- **Entonces** responde HTTP 405 y no se ejecuta ningún efecto.

### CA-3 — Protección CSRF de Apollo

- **Dado** el endpoint `/graphql`.
- **Cuando** se envía un `POST` sin `Content-Type: application/json` ni header de preflight.
- **Entonces** la petición se rechaza con HTTP 400 y el mensaje de texto de Apollo
  (`POST body missing, invalid Content-Type, or JSON object has no keys.` o el mensaje equivalente
  de la versión instalada).
- **Y** ese rechazo **no** devuelve un arreglo `errors` con `extensions.code`: ocurre antes de
  GraphQL, por lo que el formateador de errores no participa. Se documenta como excepción al
  formato `extensions.code`.
- **Y** con `Content-Type: application/json` la misma operación se acepta.

### CA-4 — Contexto con sesión

- **Dado** una petición sin cookie de sesión.
- **Cuando** se consulta `yo`.
- **Entonces** `data.yo` es `null`.
- **Y** dado un agente con cookie de sesión válida, `yo` devuelve `{ id, usuario, rol }` y nunca
  `password` ni el hash.

### CA-5 — Errores esperados con `extensions.code`

- **Dado** un error de dominio (`ErrorValidacion`, `ErrorNoEncontrado`, `ErrorAutenticacion`,
  `ErrorPermiso`, `ErrorLimite`).
- **Cuando** la respuesta pasa por el formateador de errores implementado como plugin de Apollo 4
  (`requestDidStart` → `willSendResponse`), no por una opción `formatError` del constructor.
- **Entonces** la respuesta incluye el código correspondiente (`BAD_USER_INPUT`, `NOT_FOUND`,
  `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`), el `message` en castellano y el `path`.

### CA-6 — Error no previsto oculto

- **Dado** un error no clasificado.
- **Cuando** pasa por el plugin de formateo.
- **Entonces** la respuesta es `INTERNAL_SERVER_ERROR` con el mensaje genérico
  `Error interno del servidor.`, sin stack, sin SQL, sin `extensions.exception` y sin eco de la
  entrada.

### CA-7 — Parseo y validación

- **Dado** un documento con sintaxis inválida o un campo inexistente.
- **Cuando** se envía a `/graphql`.
- **Entonces** responde `BAD_USER_INPUT`, nunca `INTERNAL_SERVER_ERROR`, y no ejecuta resolvers.

### CA-8 — SDL como única fuente de verdad

- **Dado** `src/graphql/schema.graphql` con solo los tipos y campos implementados en esta spec.
- **Cuando** se corre `npm run codegen` y `npm run typecheck`.
- **Entonces** se genera `src/graphql/generated/resolvers-types.ts`, no hay tipos de resolver
  escritos a mano y el proyecto compila con `strict: true` sin `any`.

### CA-9 — Mutaciones de test aisladas

- **Dado** `NODE_ENV=test`.
- **Cuando** se ejecuta `resetear` o `sembrar`.
- **Entonces** existen en el esquema y responden `Boolean!`.
- **Y** con `NODE_ENV=production` esas mutaciones no existen y una operación que las invoca
  devuelve `BAD_USER_INPUT`.

### CA-10 — Rutas que se conservan

- **Dado** la app montada.
- **Cuando** se consulta `GET /api/salud`.
- **Entonces** sigue respondiendo `{ ok: true, ... }`.
- **Y** `POST /api/admin/imagenes` (subida de imágenes) sigue disponible con las validaciones del
  TP4.
- **Y** las rutas REST restantes siguen funcionando hasta 019, marcadas como transitorias.

### CA-11 — Logs y operaciones nombradas

- **Dado** una operación con nombre (`query Yo { yo { id } }`).
- **Cuando** se ejecuta.
- **Entonces** el nombre queda disponible para el log del servidor y para MSW en los tests del
  front.
- **Y** el front define siempre operaciones con nombre; el servidor no exige nombre para aceptar la
  operación, porque el contrato del PDF lo plantea como convención del cliente.

### CA-12 — E2E de CSRF

- **Dado** la app real levantada con Playwright en `NODE_ENV=test` y la base reiniciada con
  `Mutation.resetear`.
- **Cuando** un cliente envía un `POST` con `Content-Type: text/plain` (un formulario simple, sin
  preflight) a `/graphql`.
- **Entonces** recibe HTTP 400 y la operación no se ejecuta.
- **Y** cuando el mismo cliente envía la operación como `application/json`, se ejecuta.
- **Y** este E2E no depende de `Mutation.sembrar`: el rechazo por CSRF ocurre antes de tocar la base.
- **Y** el E2E es el que exige el PDF para `csrfPrevention`, no solo la prueba de integración.

## 3. Contrato SDL

Esta spec agrega solo lo que implementa. El resto del esquema de referencia se incorpora en las
specs 002 a 014.

```graphql
enum Rol {
  ADMIN
  BARISTA
  MOZO
  CLIENTE
}

type Usuario {
  id: ID!
  usuario: String!
  rol: Rol!
}

type Query {
  yo: Usuario
}
```

Esquema adicional **solo para test** (`src/graphql/schema.test.graphql`), nunca en producción:

```graphql
type Mutation {
  resetear: Boolean!
  sembrar: Boolean!
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| JSON inválido o documento con sintaxis inválida | `BAD_USER_INPUT` | Mensaje de parseo apto para el cliente |
| Campo o argumento inexistente | `BAD_USER_INPUT` | `No se puede consultar el campo indicado.` o el mensaje de validación sanitizado |
| POST sin `Content-Type: application/json` | HTTP 400, sin `extensions.code` | Mensaje de texto de Apollo; el rechazo es previo a GraphQL |
| Mutación por GET | HTTP 405 | Sin ejecución |
| `resetear`/`sembrar` en producción | `BAD_USER_INPUT` | `No se puede consultar el campo indicado.` |
| Error de dominio | El código de la clase | El mensaje de la clase |
| Error no previsto | `INTERNAL_SERVER_ERROR` | `Error interno del servidor.` |

## 5. Diseño

### Resolvers

- `src/graphql/resolvers/index.ts` compone un archivo por tipo.
- `src/graphql/resolvers/query.ts` implementa `yo` leyendo `contexto.usuario`.
- `src/graphql/resolvers/test.ts` implementa `resetear` y deja `sembrar` como gancho que devuelve
  `true`; 004 la completa con datos de prueba reales. Solo se registra en test.
- Ningún resolver contiene lógica de negocio: `yo` solo mapea el usuario de la sesión.

### Contexto

`src/graphql/contexto.ts`:

```ts
interface ContextoGraphQL {
  usuario: UsuarioSesion | null;
  sesion: Sesion | null;
  loaders: Loaders;
  req: Request;
  res: Response;
}
```

- Lee la cookie `sid` con `obtenerSesion(req)` del TP4.
- No crea sesiones ni setea cookies en esta spec.
- Crea los loaders por request (en 001 el archivo puede estar vacío; se completa en 010).
- Expone `req` y `res` para que `login`/`logout` puedan setear cookies en 008.

### Errores

`src/graphql/errores.ts`:

- Clases `ErrorNoEncontrado`, `ErrorAutenticacion`, `ErrorPermiso`, `ErrorLimite`.
- `aGraphQLError(error)`: convierte `ZodError` a `BAD_USER_INPUT` con el primer mensaje legible y
  las clases anteriores a su código.
- `formatearError(error, entorno)`: traduce `GRAPHQL_VALIDATION_FAILED`, `GRAPHQL_PARSE_FAILED` y
  `BAD_REQUEST` a `BAD_USER_INPUT`; deja pasar los cinco códigos esperados; todo lo demás se
  registra en el log del servidor y se devuelve como `INTERNAL_SERVER_ERROR` genérico.
- Devuelve solo `message`, `path` y `extensions.code`: nunca `extensions.exception` ni
  `extensions.stacktrace`.
- En Apollo Server 4 no existe la opción `formatError` del constructor. El formateo se implementa
  como **plugin**: `requestDidStart` devuelve un `willSendResponse` que normaliza
  `response.body.singleResult.errors` antes de enviar. El plugin recibe el entorno para que 017
  sanitice los mensajes en producción.

### Servidor

`src/graphql/servidor.ts`:

- `crearServidorGraphQL(opciones)` con `@apollo/server`.
- `makeExecutableSchema` de `@graphql-tools/schema` (agregar la dependencia explícita).
- En test concatena `schema.test.graphql`; en producción solo `schema.graphql`.
- `csrfPrevention: true`, `includeStacktraceInErrorResponses: false` y el plugin
  `formateoDeErrores(entorno)` (no la opción `formatError`, inexistente en Apollo 4).
- `expressMiddleware(server, { context })` montado en `src/app.ts` sobre Express 4.
- El rechazo de CSRF ocurre en el middleware HTTP antes de GraphQL: HTTP 400 con mensaje de texto,
  sin `extensions.code`. Se documenta como excepción deliberada.
- `crearApp(entorno)` permite instanciar la app con `NODE_ENV` distinto para los tests de
  producción de 011, 017 y 018.

### Codegen

- `codegen.ts` en la raíz con `schema: src/graphql/schema.graphql` y
  `generates: src/graphql/generated/resolvers-types.ts` usando `typescript` y
  `typescript-resolvers`.
- `contextType` apunta a `ContextoGraphQL`.
- `npm run codegen` se ejecuta antes de `typecheck` cuando cambia el SDL.

### Infraestructura E2E

- `playwright.config.ts` en la raíz con `webServer`, `NODE_ENV=test` y `DB_DRIVER=pglite`. Se crea
  acá, no en 019, porque el E2E de CSRF (CA-12) ya lo necesita.
- `tests/e2e/helpers.ts` expone `reiniciarBase()` (ejecuta `Mutation.resetear`) para el `beforeEach`.
- Las credenciales de los E2E se fijan en `webServer.env` con `SEED_*_PASSWORD`; nunca se escriben
  contraseñas en el código.
- 004 completa `Mutation.sembrar` con datos de dominio; 001 solo garantiza que la mutación existe.

### Riesgos de seguridad

- No se implementan todavía profundidad, costo, alias, batching ni tamaño: los cubren 011–018.
- El plugin de formateo es la última barrera: debe ser unitariamente probado para no filtrar stack
  ni SQL.
- El esquema de test no debe quedar accesible en producción; el ensamblado es condicional.
- `csrfPrevention` no reemplaza la cookie `SameSite` del TP4.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `yo` | `null` | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar `@graphql-tools/schema`, `codegen.ts` y actualizar los scripts de test.
2. Crear `schema.graphql`, `schema.test.graphql`, contexto, errores y servidor con el plugin de
   formateo.
3. Montar `expressMiddleware` y conservar salud, imágenes y REST transitorio.
4. Implementar `yo`, `resetear` y el gancho de `sembrar`; crear `playwright.config.ts` y
   `tests/e2e/helpers.ts`.
5. Escribir tests de CA-1 a CA-12, incluido el E2E de CSRF, y dejar `npm test`, `typecheck` y
   `codegen` en verde.

## 8. Fuera de alcance

- Las diez funcionalidades de negocio (van en 002–010).
- Los límites de seguridad (011–018).
- El retiro de las rutas REST (019).
- La pantalla de barra y el cliente GraphQL del front (019–021).

## 9. Decisiones y preguntas resueltas

- Se adopta Spec-Kit con `spec.md`, `plan.md` y `tasks.md`.
- El SDL se agrega por partes: cada spec declara solo los campos que implementa, para que no haya
  resolvers stub que devuelvan errores internos.
- `yo` se implementa en 001 porque depende solo del contexto; 008 agrega login/logout y vuelve a
  probar `yo`.
- Las mutaciones `resetear` y `sembrar` viven en un SDL de test separado y se ensamblan solo con
  `NODE_ENV=test`. `resetear` limpia y vuelve a sembrar usuarios y catálogo (y, desde 004, las
  mesas); `sembrar` se completa en 004, que es la primera spec con todo el modelo de pedidos
  disponible.
- La infraestructura E2E (`playwright.config.ts` y `tests/e2e/helpers.ts`) se crea en 001 porque el
  E2E de CSRF la necesita. Así 001, 008, 010, 015 y 018 no dependen de 019 para quedar en verde.
- El retiro de REST se difiere a 019 para no romper la batería del TP4 durante la migración.
- El formateo de errores es un plugin de Apollo 4, no la opción `formatError` de Apollo 3.
- El rechazo de CSRF se prueba como HTTP 400 con mensaje de Apollo; no se fuerza un
  `extensions.code` artificial porque el rechazo es anterior a GraphQL.
- `npm test` debe ejecutar `tests/graphql/**` y `npm run test:seguridad` debe ejecutar
  `tests/seguridad-graphql/**`; se actualizan ambos scripts en esta spec.
