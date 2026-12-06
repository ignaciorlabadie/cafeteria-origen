# Especificación: 001 — Esquema base y endpoint GraphQL

**Rama**: `feature/001-esquema-base`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 1 — Un único endpoint
**Depende de**: Fase 0 (infraestructura, PGlite, Vitest, Spec-Kit)

## 1. Contexto

Hoy toda la API vive en rutas REST (`src/routes/*.routes.ts`). Esta spec monta Apollo Server 4
sobre el Express existente en `POST /graphql`, define el contexto que lee la sesión del TP4,
centraliza el formato de errores con `extensions.code` (opción `formatError` de Apollo 4), crea los
helpers de autorización y deja el proyecto listo para que cada funcionalidad agregue su fragmento
de SDL y sus resolvers.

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
- **Cuando** se envía esa mutación por `GET /graphql` **con** el header
  `apollo-require-preflight: true` (sin ese header, `csrfPrevention` la corta antes con HTTP 400).
- **Entonces** responde HTTP 405 y no se ejecuta ningún efecto.
- **Y** sin el header de preflight responde HTTP 400 por CSRF y tampoco se ejecuta.

### CA-3 — Protección CSRF de Apollo

- **Dado** el endpoint `/graphql`.
- **Cuando** se envía un `POST` con `Content-Type: text/plain` (un formulario simple, sin
  preflight) y sin `x-apollo-operation-name` ni `apollo-require-preflight`.
- **Entonces** la petición se rechaza con HTTP 400 y el mensaje de Apollo
  (`This operation has been blocked as a potential Cross-Site Request Forgery (CSRF)...`), y la
  operación no se ejecuta.
- **Y** ese rechazo **no** devuelve un arreglo `errors` con `extensions.code`: ocurre antes de
  GraphQL, por lo que `formatError` no participa. Se documenta como excepción al formato
  `extensions.code` y a la regla de mensajes en castellano.
- **Y** con `Content-Type: application/json` la misma operación se acepta.

### CA-4 — Contexto con sesión

- **Dado** una petición sin cookie de sesión.
- **Cuando** se consulta `yo`.
- **Entonces** `data.yo` es `null`.
- **Y** dado un agente con cookie de sesión válida, `yo` devuelve `{ id, usuario, rol }` con `rol`
  en el enum (`ADMIN`, `BARISTA`, `MOZO`, `CLIENTE`) aunque en la base esté en minúsculas, y nunca
  `password` ni el hash.

### CA-5 — Errores esperados con `extensions.code`

- **Dado** un error de dominio (`ErrorValidacion`, `ErrorNoEncontrado`, `ErrorAutenticacion`,
  `ErrorPermiso`, `ErrorLimite`) o un `ZodError`.
- **Cuando** la respuesta pasa por `formatError` (opción del constructor de Apollo Server 4).
- **Entonces** la respuesta incluye el código correspondiente (`BAD_USER_INPUT`, `NOT_FOUND`,
  `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`), el `message` en castellano y el `path`.

### CA-6 — Error no previsto oculto

- **Dado** un error no clasificado (por ejemplo, un error de la base con SQL en el mensaje).
- **Cuando** pasa por `formatError`.
- **Entonces** la respuesta es `INTERNAL_SERVER_ERROR` con el mensaje genérico
  `Error interno del servidor.`, sin `extensions.stacktrace`, sin SQL, sin `extensions.exception`
  y sin eco de la entrada.
- **Y** el error original se registra en el log del servidor.

### CA-7 — Parseo y validación

- **Dado** un documento con sintaxis inválida o un campo inexistente.
- **Cuando** se envía a `/graphql`.
- **Entonces** responde con HTTP 400 (comportamiento de Apollo 4 para errores de parseo y
  validación) y `errors[0].extensions.code` es `BAD_USER_INPUT`, nunca `INTERNAL_SERVER_ERROR`.
- **Y** no ejecuta resolvers.

### CA-8 — SDL como única fuente de verdad

- **Dado** `src/graphql/schema.graphql` con solo los tipos y campos implementados en esta spec.
- **Cuando** se corre `npm run codegen` y luego `npm run typecheck`.
- **Entonces** se genera `src/graphql/generated/resolvers-types.ts`, `typecheck` pasa con
  `strict: true` y una búsqueda de `: any` o `as any` en `src/graphql/` no encuentra resultados.
- **Y** el mapa de resolvers se tipa con `Resolvers` del archivo generado (si se agrega un campo al
  SDL sin resolver tipado, `typecheck` falla).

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
- **Y** la subida de imágenes del TP4 sigue disponible con sus validaciones (se renombra a
  `POST /api/admin/imagenes` en 019).
- **Y** las rutas REST restantes siguen funcionando hasta 019, marcadas como transitorias.

### CA-11 — Operaciones nombradas en el log

- **Dado** una operación con nombre (`query Yo { yo { id } }`).
- **Cuando** se ejecuta.
- **Entonces** el logger del servidor (espiado en el test) recibe una entrada con
  `operationName: "Yo"`.
- **Y** el servidor no exige nombre para aceptar la operación: el PDF lo plantea como convención
  del cliente, que se verifica en 019.

### CA-12 — `/graphql` exento del double-submit del TP4

- **Dado** un agente con sesión válida y sin header `X-CSRF-Token`.
- **Cuando** envía un `POST /graphql` con `Content-Type: application/json`.
- **Entonces** la operación se ejecuta (no recibe el 403 de `verificarCsrf`).
- **Y** si el `Origin` es de otro host, se rechaza con HTTP 403: el chequeo de origen del TP4 se
  conserva para `/graphql`.
- **Y** las demás rutas que cambian estado siguen exigiendo el token double-submit.

### CA-13 — Helpers de autorización

- **Dado** `exigirSesion(contexto)` y `exigirRol(contexto, ...roles)`.
- **Cuando** se invocan con un contexto anónimo, de cliente, de barista y de admin.
- **Entonces** el anónimo produce `ErrorAutenticacion` (`UNAUTHENTICATED`), un rol no incluido
  produce `ErrorPermiso` (`FORBIDDEN`) y un rol incluido devuelve el usuario.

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

Esquema adicional **solo para test** (`src/graphql/schema.test.graphql`), nunca en producción.
Usa `extend type` para no chocar con el `type Mutation` que agrega 004:

```graphql
type Mutation {
  _vacio: Boolean
}

extend type Mutation {
  resetear: Boolean!
  sembrar: Boolean!
}
```

> Mientras `schema.graphql` no declare `Mutation` (hasta 004), el archivo de test declara el tipo
> base con un campo `_vacio` interno. A partir de 004 se quita esa declaración y queda solo el
> `extend type Mutation`.

## 4. Errores

| Caso | HTTP | `extensions.code` | Mensaje esperado |
|---|---|---|---|
| JSON inválido o documento con sintaxis inválida | 400 | `BAD_USER_INPUT` | Mensaje de parseo apto para el cliente |
| Campo o argumento inexistente | 400 | `BAD_USER_INPUT` | Mensaje de validación (sanitizado en producción por 017) |
| POST `text/plain` sin header de preflight | 400 | Sin `extensions.code` | Mensaje CSRF de Apollo; rechazo previo a GraphQL |
| Mutación por GET con preflight | 405 | — | Sin ejecución |
| `Origin` de otro host | 403 | — | `Origen de la petición no permitido.` |
| `resetear`/`sembrar` en producción | 400 | `BAD_USER_INPUT` | Mensaje de validación |
| Error de dominio | 200 | El código de la clase | El mensaje de la clase |
| Error no previsto | 200 | `INTERNAL_SERVER_ERROR` | `Error interno del servidor.` |

## 5. Diseño

### Resolvers

- `src/graphql/resolvers/index.ts` compone un archivo por tipo y se tipa con `Resolvers`.
- `src/graphql/resolvers/query.ts` implementa `yo` leyendo `contexto.usuario`.
- `src/graphql/resolvers/test.ts` implementa `resetear` y deja `sembrar` como gancho que devuelve
  `true`; 004 la completa con datos de prueba reales. Solo se registra en test.
- Ningún resolver contiene lógica de negocio: `yo` solo mapea el usuario de la sesión.

### Contexto

`src/graphql/contexto.ts`:

```ts
interface ContextoGraphQL {
  usuario: UsuarioSesion | null; // rol ya mapeado al enum Rol (mayúsculas)
  sesion: Sesion | null;
  loaders: Loaders;
  req: Request;
  res: Response;
}
```

- Lee la cookie `sid` con `obtenerSesion(req)` del TP4.
- Mapea el rol de la base (`'admin' | 'barista' | 'mozo' | 'cliente'`) al enum `Rol` con una
  función `aRolGraphQL()` única. Un rol desconocido deja `usuario = null`.
- No crea sesiones ni setea cookies en esta spec.
- Crea los loaders por request (en 001 el archivo puede estar vacío; se completa en 010).
- Expone `req` y `res` para que `login`/`logout` puedan setear cookies en 008.

### Errores y seguridad

`src/graphql/errores.ts`:

- Clases `ErrorValidacion`, `ErrorNoEncontrado`, `ErrorAutenticacion`, `ErrorPermiso`,
  `ErrorLimite`, cada una con su `extensions.code`.
- `aGraphQLError(error)`: convierte `ZodError` a `BAD_USER_INPUT` con el primer mensaje legible.

`src/graphql/seguridad.ts` (la estructura del PDF ubica acá `formatError`):

- `formatError(formattedError, error)` — opción del constructor de Apollo Server 4:
  - traduce `GRAPHQL_VALIDATION_FAILED`, `GRAPHQL_PARSE_FAILED` y `BAD_REQUEST` a
    `BAD_USER_INPUT`;
  - deja pasar los cinco códigos esperados;
  - todo lo demás se registra en el log y se devuelve como `INTERNAL_SERVER_ERROR` genérico;
  - devuelve solo `message`, `path`, `locations` y `extensions.code`: nunca `stacktrace` ni
    `exception`.
- `crearFormatError(entorno)` devuelve la función parametrizada por entorno, para que 017
  sanitice los mensajes de validación en producción y para que 013/014 conserven el código
  `TOO_MANY_REQUESTS` de sus reglas.
- `exigirSesion(contexto)` y `exigirRol(contexto, ...roles: Rol[])` (CA-13).

### Servidor

`src/graphql/servidor.ts`:

- `crearServidorGraphQL({ entorno })` con `@apollo/server`.
- `makeExecutableSchema` de `@graphql-tools/schema` (agregar la dependencia explícita).
- En test concatena `schema.test.graphql`; en producción solo `schema.graphql`.
- `csrfPrevention: true`, `includeStacktraceInErrorResponses: false` y
  `formatError: crearFormatError(entorno)`.
- Un plugin mínimo `requestDidStart` → `didResolveOperation` registra `operationName` (CA-11).
- `expressMiddleware(server, { context })` montado en `src/app.ts` sobre Express 4.
- `crearApp(entorno)` permite instanciar la app con `NODE_ENV` distinto para los tests de
  producción de 011, 017 y 018.

### CSRF

- `src/middleware/csrf.ts`: se agrega `/graphql` a las rutas exentas del double-submit, pero
  **no** del chequeo `mismoOrigen` (CA-12). Se documenta en el comentario del módulo: la falla 8
  queda cubierta en `/graphql` por `csrfPrevention` + `SameSite=Lax` + `Origin`.

### Codegen

- `codegen.ts` en la raíz con `schema: ['src/graphql/schema.graphql', 'src/graphql/schema.test.graphql']`,
  para que los resolvers de test también queden tipados, y
  `generates: src/graphql/generated/resolvers-types.ts` usando `typescript` y
  `typescript-resolvers`.
- `contextType` apunta a `ContextoGraphQL`; `mappers` apunta a las filas de la base cuando un tipo
  GraphQL se arma desde una fila (por ejemplo, `Pedido` desde `FilaPedido`).
- `npm run codegen` se ejecuta antes de `typecheck` cuando cambia el SDL.

### Riesgos de seguridad

- No se implementan todavía profundidad, costo, alias, batching ni tamaño: los cubren 011–018.
- `formatError` es la última barrera: tiene tests unitarios para no filtrar stack ni SQL.
- El esquema de test no debe quedar accesible en producción; el ensamblado es condicional.
- Exceptuar `/graphql` del double-submit solo es seguro con `csrfPrevention` activo, cookie
  `SameSite` y chequeo de `Origin`; los tres se prueban.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `yo` | `null` | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar `@graphql-tools/schema`, `codegen.ts` y actualizar los scripts de test.
2. Crear `schema.graphql`, `schema.test.graphql`, contexto, errores, `seguridad.ts` y servidor.
3. Montar `expressMiddleware`, exceptuar `/graphql` del double-submit y conservar salud, imágenes y
   REST transitorio.
4. Implementar `yo`, `resetear` y el gancho de `sembrar`.
5. Escribir tests de CA-1 a CA-13 y dejar `npm test`, `typecheck` y `codegen` en verde.

## 8. Fuera de alcance

- Las diez funcionalidades de negocio (van en 002–010).
- Los límites de seguridad (011–018).
- El retiro de las rutas REST (019).
- La pantalla de barra y el cliente GraphQL del front (019–021).
- La configuración de Playwright (019).

## 9. Decisiones y preguntas resueltas

- Se adopta Spec-Kit con `spec.md`, `plan.md` y `tasks.md`.
- El SDL se agrega por partes: cada spec declara solo los campos que implementa, para que no haya
  resolvers stub que devuelvan errores internos.
- `yo` se implementa en 001 porque depende solo del contexto; 008 agrega login/logout y vuelve a
  probar `yo`.
- Las mutaciones `resetear` y `sembrar` viven en un SDL de test separado y se ensamblan solo con
  `NODE_ENV=test`. `resetear` limpia y vuelve a sembrar usuarios y catálogo (y, desde 004, las
  mesas); `sembrar` se completa en 004.
- El formateo de errores usa la opción `formatError` de Apollo Server 4, en `seguridad.ts`, como
  pide la estructura del PDF.
- Los helpers de autorización nacen acá para que 006, 007 y 009 los usen desde su primer commit.
- `/graphql` queda exento del double-submit del TP4; la falla 8 se cubre con `csrfPrevention`,
  `SameSite` y `Origin`.
- El CSRF de punta a punta se prueba con Supertest (nivel de integración HTTP del PDF), no con
  Playwright.
- `npm test` debe ejecutar `tests/graphql/**` y `npm run test:seguridad` debe ejecutar
  `tests/seguridad-graphql/**`; se actualizan ambos scripts en esta spec.
