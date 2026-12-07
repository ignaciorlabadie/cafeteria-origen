# Seguridad GraphQL — fallas 25 a 32

Para cada falla nueva: qué es, cómo se observó en la app, cómo se corrigió, qué test la cubre y qué
cambiaría en un proyecto real. Las 24 fallas del TP4 siguen documentadas en `VULNERABILIDADES.md` y
cubiertas por `npm run test:seguridad`.

| Falla | Spec | Estado |
|---|---|---|
| 25 · Introspección abierta | [011](specs/011-introspeccion/spec.md) | ✅ Corregida |
| 26 · Abuso de alias | 012 | ⬜ |
| 27 · Consultas profundas | [013](specs/013-profundidad/spec.md) | ✅ Corregida |
| 28 · Consultas costosas | 014 | ⬜ |
| 29 · Batching sin límite | [015](specs/015-batching/spec.md) | ✅ Corregida |
| 30 · Autorización por campo | 016 | ⬜ |
| 31 · Sugerencias que filtran el esquema | [017](specs/017-sugerencias/spec.md) | ✅ Corregida |
| 32 · Cuerpo sin límite | [018](specs/018-tamano/spec.md) | ✅ Corregida |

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

---

## Falla 27 · Consultas profundas

**Qué es.** El esquema tiene un ciclo: `Pedido.mesa → Mesa.pedidos → Pedido.mesa → …`. Con él se
puede armar una consulta tan profunda como se quiera, y cada nivel multiplica el trabajo del
servidor (cada pedido trae su mesa, cada mesa todos sus pedidos, y así). Una sola petición de pocos
kilobytes alcanza para dejar al servidor y a la base ocupados.

**Cómo se observó** (07/12): `query Siete` (profundidad 7) pasaba la validación y se ejecutaba. No
había ningún límite: una consulta de profundidad 100 generada con un bucle también se aceptaba.

```graphql
query Siete { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } }
```

**Cómo se corrigió** (`src/graphql/seguridad.ts` y `servidor.ts`):

```ts
export const PROFUNDIDAD_MAXIMA = 6;
export const reglasDeValidacion: ValidationRule[] = [depthLimit(PROFUNDIDAD_MAXIMA)];
// servidor.ts
validationRules: reglasDeValidacion,
```

La regla corre durante la **validación**, antes de ejecutar: ningún resolver ni consulta SQL se
dispara. `graphql-depth-limit` cuenta los campos raíz como profundidad 0 e ignora los campos de
introspección (`__…`). Su mensaje original incluye el nombre de la operación (`'Siete' exceeds
maximum operation depth of 6`); `formatError` lo reemplaza con la tabla `TRADUCCIONES` por un
mensaje fijo en castellano.

**Antes y después** (Docker, 07/12):

| Consulta | Antes | Después |
|---|---|---|
| `query Siete` (profundidad 7) | Se ejecutaba | HTTP 400, `GRAPHQL_VALIDATION_FAILED`, «La consulta supera la profundidad máxima permitida (6).» |
| `query Seis` (profundidad 6) | Se ejecutaba | Se ejecuta |

La consulta legítima más profunda del front (`pedidos { items { producto { variedad { nombre } } } }`)
tiene profundidad 4.

**Tests.** `tests/graphql/seguridad-profundidad.test.ts`: CA-1 a CA-7, incluidas la profundidad
escondida en fragmentos, una mutación profunda que no crea pedidos, una consulta de profundidad 100
rechazada en menos de 1 segundo y la introspección completa aceptada. Controles `GQL-03` y `GQL-04`.

**Reflexión para un proyecto real.**

- La profundidad no mide el costo: una consulta de profundidad 2 con 50 alias o listas enormes puede
  ser más cara que una de profundidad 6. Por eso se complementa con el límite de alias (012) y de
  costo (014).
- El límite tiene que estar en el servidor y no en el front: el atacante no usa nuestro front.
- Otra defensa es no exponer ciclos innecesarios en el esquema. Acá `Mesa.pedidos` se mantiene
  porque lo usa el mozo, pero queda protegido por rol (spec 006 y falla 30).

---

## Falla 29 · Batching sin límite

**Qué es.** Algunos servidores GraphQL aceptan un arreglo de operaciones en un mismo cuerpo
(`[{ "query": … }, { "query": … }, …]`) y las ejecutan todas. Para cualquier control que cuente
peticiones (rate limit por IP, registro, auditoría) eso es **una** petición, aunque haga N
operaciones: 100 intentos de `login` en una sola petición, por ejemplo.

**Cómo se observó** (07/12, Docker):

- Un arreglo de 2 operaciones respondía HTTP 400 con `Operation batching disabled.`: estaba cerrado,
  pero **solo por el valor por defecto** de Apollo 4. Nada en el código lo decía, y un cambio de
  versión o de configuración lo podía abrir sin que fallara ningún test. El mensaje estaba en inglés.
- Caso vecino: un documento con dos operaciones y sin `operationName` respondía «Error interno del
  servidor.» con `INTERNAL_SERVER_ERROR` y dejaba un «error inesperado» en el log. Era un error del
  cliente, pero `formatError` (spec 001) no conocía el código de Apollo `OPERATION_RESOLUTION_FAILURE`
  (`USO-DE-IA.md`, entrada 6).

**Cómo se corrigió**:

```ts
// servidor.ts
allowBatchedHttpRequests: false,
// seguridad.ts: TRADUCCIONES
{ patron: /^Operation batching disabled\.$/, mensaje: 'No se permite enviar varias operaciones en una misma petición.' },
// seguridad.ts: ERRORES_DE_PETICION (→ BAD_REQUEST)
OPERATION_RESOLUTION_FAILURE: 'La petición tiene varias operaciones: indicá cuál ejecutar con operationName.',
```

**Antes y después** (Docker, 07/12):

| Petición | Antes | Después |
|---|---|---|
| Arreglo de 2 operaciones | 400, «Operation batching disabled.» | 400, `BAD_REQUEST`, «No se permite enviar varias operaciones en una misma petición.» |
| `query A … query B …` sin `operationName` | 400, `INTERNAL_SERVER_ERROR`, «Error interno del servidor.» y error en el log | 400, `BAD_REQUEST`, «La petición tiene varias operaciones: indicá cuál ejecutar con operationName.», sin log |
| `query A … query B …` con `operationName: "A"` | 200, solo A | 200, solo A |

**Tests.** `tests/graphql/seguridad-batching.test.ts` (por HTTP, con Supertest): CA-1 a CA-5 y CA-7.
El conteo de pedidos de CA-2 queda como `test.todo` hasta que exista `crearPedido` (spec 004).
Control `GQL-05`.

**Reflexión para un proyecto real.**

- Se descartó la alternativa del enunciado (permitir hasta 5 operaciones): ninguna pantalla lo
  necesita y «deshabilitado» se verifica con un solo control.
- Dentro de una sola operación, los **alias** permiten algo parecido al batching
  (`a: login(…) b: login(…) …`). Por eso la falla 26 (spec 012) limita los alias y cuenta cada
  intento de login, no cada petición.
- Escribir explícitamente los valores de seguridad, aunque coincidan con el valor por defecto, hace
  que la decisión quede a la vista y la pueda verificar el checklist.

---

## Falla 31 · Sugerencias que filtran el esquema

**Qué es.** Cuando una consulta pide un campo que no existe, `graphql` responde con sugerencias:
«Cannot query field "productoz" on type "Query". Did you mean "producto" or "productos"?». Con la
introspección cerrada (falla 25), un atacante igual puede reconstruir el esquema probando nombres y
leyendo las sugerencias. Además, varios mensajes de validación repiten el valor que mandó el
cliente, lo que contradice la regla del TP4 de no reflejar la entrada (fallas 5–7).

**Cómo se observó** (07/12, Docker):

| Petición | Respuesta |
|---|---|
| `query { productoz }` | «Cannot query field "productoz" on type "Query". Did you mean "producto" or "productos"?» |
| `crearResena(texto: "x", puntaje: "<img src=x onerror=alert(1)>")` | «Int cannot represent non-integer value: "<img src=x onerror=alert(1)>"» |
| Variable `$f` con `{ "tipo": "<b>X</b>" }` | «Variable "$f" got invalid value "<b>X</b>" at "f.tipo"; Value "<b>X</b>" does not exist in "TipoProducto" enum.» |
| `query { productos { id ` (incompleta) | «Syntax Error: Expected Name, found <EOF>.» |
| `__schema` en producción (después de la 011) | Mensaje de Apollo que explica cómo habilitar la introspección |

**Cómo se corrigió** (`src/graphql/seguridad.ts`). `formatError` pasó a crearse por entorno con
`crearFormatError(entorno)`. Para cada error con código público, `mensajePublico()` decide el
mensaje en este orden:

1. **Mensajes propios** (profundidad de la 013, batching y `operationName` de la 015): se respetan
   siempre.
2. **Coerción de variables** (`BAD_USER_INPUT` sin `path`, que solo genera Apollo antes de ejecutar):
   «El valor de una variable no es válido.», en todos los entornos.
3. **Coerción de literales** (`GRAPHQL_VALIDATION_FAILED` con «cannot represent», «got invalid value»,
   etc.): «Un argumento tiene un valor inválido.», en todos los entornos.
4. **En producción**, cualquier otro error de validación o sintaxis: «La consulta no es válida.».

Los `BAD_USER_INPUT` que lanzan los resolvers tienen `path` y conservan su mensaje en castellano.

**Antes y después** (Docker, 07/12; desarrollo en el puerto 8080 y un contenedor con
`NODE_ENV=production` en el 8081):

| Petición | Desarrollo | Producción |
|---|---|---|
| `query { productoz }` | Conserva «Did you mean…» (ayuda a desarrollar) | «La consulta no es válida.» |
| Literal `<img …>` en `puntaje` | «Un argumento tiene un valor inválido.» | Igual |
| Variable `<b>X</b>` | «El valor de una variable no es válido.» | Igual |
| Sintaxis incompleta | Mensaje de `graphql` | «La consulta no es válida.» |
| `__schema` | Responde el esquema | «La consulta no es válida.» |

**Tests.** `tests/graphql/seguridad-sugerencias.test.ts`: CA-1 a CA-9 (CA-6 y CA-7 en development,
test y production). Los tests de `formatError` de la 001 (CA-11 a CA-13) siguen en verde sin
cambios. Control `GQL-06`. El origen del problema está en `USO-DE-IA.md`, entrada 8.

**Reflexión para un proyecto real.**

- El costo es depurar con menos información en producción. Se acepta porque son errores del cliente:
  quien desarrolla los ve completos en su entorno, y los errores del servidor siguen yendo completos
  al log.
- Las expresiones que reconocen los mensajes de coerción dependen del texto de `graphql` 16; si se
  actualiza la dependencia, CA-6 y CA-7 lo detectan.
- Escapar en el front (`textContent`) es necesario pero no suficiente: el servidor no sabe qué
  cliente va a mostrar el mensaje, así que no debe devolver la entrada (defensa en profundidad).

---

## Falla 32 · Cuerpo sin límite

**Qué es.** Antes de que actúe cualquier otro límite (profundidad, alias, costo), el servidor tiene
que leer el cuerpo, parsear el JSON y después parsear y validar el documento GraphQL. Con un cuerpo
enorme, ese trabajo y la memoria que ocupa ya son el ataque: no hace falta que la operación sea
válida.

**Cómo se observó** (07/12, Docker): `/graphql` usaba el parser global del TP4, con límite de 1 MB.

| Cuerpo enviado a `POST /graphql` | Respuesta |
|---|---|
| 150 KB | HTTP 200, se ejecutaba |
| 1,2 MB | HTTP 413, `{"error":"request entity too large"}`: formato REST y en inglés |

**Cómo se corrigió** (`src/app.ts` y `src/graphql/seguridad.ts`):

```ts
export const LIMITE_CUERPO_GRAPHQL = '100kb';
// app.ts, ANTES del parser global de 1 MB
app.use('/graphql', express.json({ limit: LIMITE_CUERPO_GRAPHQL }), manejarCuerpoGrande);
app.use(express.json({ limit: '1mb' }));
```

El orden es la clave: si el parser global corriera primero, ya habría leído hasta 1 MB y el límite
de 100 KB no tendría efecto. El global no vuelve a leer un cuerpo que ya se leyó. `manejarCuerpoGrande`
es un manejador de errores de Express que responde el 413 en formato GraphQL; cualquier otro error
sigue hacia el manejador del TP4.

**Antes y después** (Docker, 07/12):

| Cuerpo | Antes | Después |
|---|---|---|
| 90 KB | 200 | 200 |
| 150 KB | 200, se ejecutaba | 413, `BAD_REQUEST`, «La petición supera el tamaño máximo permitido (100 KB).» |
| 1,2 MB | 413 en formato REST y en inglés | 413, mismo error en formato GraphQL |

La operación más grande del front (un pedido de 20 ítems) ocupa menos de 2 KB.

**Tests.** `tests/graphql/seguridad-tamano.test.ts` (por HTTP): CA-1 a CA-6, incluido un cuerpo
enviado por partes sin `Content-Length` (el límite se aplica igual), un cuerpo grande con sesión y
sin token anti-CSRF (nunca 200) y una ruta REST que conserva su límite de 1 MB. Controles `GQL-07`
(el parser propio en `app.ts`) y `GQL-08` (el valor de 100 KB).

**Reflexión para un proyecto real.**

- En producción este límite suele ponerse también antes de la app, en el proxy inverso (por
  ejemplo, `client_max_body_size` en nginx), para que el cuerpo no llegue a Node.
- El tamaño no reemplaza a los límites de profundidad (013) ni de costo (014): una consulta de 2 KB
  puede ser carísima. Cada límite corta un ataque distinto, y en orden: primero el tamaño, después
  la validación y recién después la ejecución.
