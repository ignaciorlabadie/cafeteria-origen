# Seguridad GraphQL — fallas 25 a 32

Para cada falla nueva: qué es, cómo se observó en la app, cómo se corrigió, qué test la cubre y qué
cambiaría en un proyecto real. Las 24 fallas del TP4 siguen documentadas en `INFORME.md` y
cubiertas por `npm run test:seguridad`.

| Falla | Spec | Estado |
|---|---|---|
| 25 · Introspección abierta | [011](specs/011-introspeccion/spec.md) | ✅ Corregida |
| 26 · Abuso de alias | [012](specs/012-alias-rate/spec.md) | ✅ Corregida |
| 27 · Consultas profundas | [013](specs/013-profundidad/spec.md) | ✅ Corregida |
| 28 · Consultas costosas | [014](specs/014-costo/spec.md) | ✅ Corregida |
| 29 · Batching sin límite | [015](specs/015-batching/spec.md) | ✅ Corregida |
| 30 · Autorización por campo | [016](specs/016-auth-campo/spec.md) | ✅ Corregida |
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

## Falla 26 · Abuso de alias

**Qué es.** Un alias le pone otro nombre a un campo dentro de la respuesta, y con eso el mismo campo
se puede pedir muchas veces en una sola operación:

```graphql
mutation Alias {
  a1: login(usuario: "barista", contrasena: "clave1") { id }
  a2: login(usuario: "barista", contrasena: "clave2") { id }
  # … a1000
}
```

Sirve para dos ataques. El primero es probar muchas contraseñas en una petición, porque un rate limit
que cuenta peticiones ve una sola. El segundo es multiplicar el trabajo del servidor
(`p1: productos { … } p2: productos { … } …`) sin mandar más peticiones.

**Cómo se observó** (08/12, app en Docker antes de la 012): `query Once`, con 11 alias de
`yo { id }`, respondía HTTP 200 y ejecutaba los 11 campos. No había límite: una operación con 1000
alias también pasaba la validación.

**Cómo se corrigió.** En dos partes:

1. **Límite de alias** (`src/graphql/seguridad.ts`, spec 012). Es una regla de validación propia,
   porque no hay una dependencia instalada que cuente alias:

   ```ts
   export const ALIAS_MAXIMO = 10;
   export const reglasDeValidacion: ValidationRule[] = [
     depthLimit(PROFUNDIDAD_MAXIMA),
     limiteDeAlias(ALIAS_MAXIMO),
   ];
   ```

   `limiteDeAlias` cuenta los campos con alias de cada operación, también los que llegan por
   fragmentos. Un fragmento suma sus alias cada vez que se usa, pero su total se calcula una sola
   vez, así que una «bomba de fragmentos» no se expande: solo se suman números. Como corre en la
   validación, una operación con más de 10 alias no llega a ningún resolver ni a la base.
2. **Rate limit por intento** (`src/services/intentos.service.ts`, spec 008). El login cuenta cada
   ejecución del resolver, no cada petición. Además, como `login` devuelve `Usuario!`, el primer
   alias que falla corta la mutación y los siguientes no se ejecutan, así que 10 alias incorrectos
   cuentan un intento.

**Antes y después** (Docker, 08/12):

| Operación | Antes | Después |
|---|---|---|
| `query Once` (11 alias) | HTTP 200, se ejecutaban los 11 | HTTP 400, `GRAPHQL_VALIDATION_FAILED`, «La consulta supera la cantidad máxima de alias permitida (10).» |
| `query Diez` (10 alias) | Se ejecutaba | Se ejecuta |
| 5 peticiones con 10 `login` incorrectos | — (la 008 ya contaba por intento) | 5 intentos; la 6.ª petición responde `TOO_MANY_REQUESTS` aunque la contraseña sea correcta (verificado con el test CA-9, no en Docker) |

**Tests.** `tests/graphql/seguridad-alias.test.ts` (en `npm run test:seguridad`), CA-1 a CA-9:

- alias escondidos en un fragmento usado dos veces;
- 11 alias de `login`, que no ejecutan SQL ni cuentan intentos;
- 1000 alias rechazados en menos de 1 segundo;
- el mismo mensaje en producción;
- el caso límite del rate limit.

Controles `GQL-09` y `GQL-10`.

**Reflexión para un proyecto real.**

- El número 10 es una decisión del grupo, no del enunciado. Deja margen al front, que hoy no usa
  alias, y a la prueba de la 008, que manda 6. Lo correcto es medirlo contra las operaciones reales
  del cliente y dejarlo apenas por encima.
- Limitar alias no limita el costo: 10 alias de una lista grande siguen siendo caros. Por eso va
  junto con el límite de costo (falla 28, spec 014).
- El rate limit tiene que contar lo que se quiere proteger (intentos de contraseña), no la unidad de
  transporte (peticiones HTTP). En GraphQL una petición puede contener muchas acciones.
- Con operaciones persistidas (solo se aceptan consultas registradas por hash), este ataque
  desaparece casi por completo: el cliente no puede escribir operaciones propias.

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

## Falla 28 · Consultas costosas

**Qué es.** El límite de profundidad (falla 27) no mide cuánto trabajo pide una consulta. Con pocas
líneas y profundidad 5 se pueden anidar **listas dentro de listas**: cada pedido trae su mesa, cada
mesa todos sus pedidos y cada uno de esos pedidos sus ítems. El tamaño de la respuesta crece como
pedidos × pedidos por mesa × ítems, y además antes de la corrección ninguna lista tenía tope:
`productos`, `pedidos`, `resenas` y `usuarios` devolvían la tabla entera.

**Cómo se observó** (16/12): sobre el código anterior a la spec 014 (commit `7fef301~1`), con PGlite,
60 pedidos de 2 ítems repartidos en 3 mesas y sesión de barista, se ejecutó:

```graphql
query CaraSinLimit { pedidos { mesa { pedidos { items { producto { nombre } } } } } }
```

Una consulta de 80 caracteres devolvió **6 121 objetos y 133 KB** de JSON. Con 60 pedidos ya hay
1 200 pedidos repetidos dentro de las mesas; el crecimiento es cuadrático, así que con unos miles de
pedidos la misma consulta alcanza para dejar al servidor y a la base ocupados. DataLoader (010)
mantiene bajo el número de consultas SQL (4), pero no reduce la cantidad de objetos que el servidor
arma y serializa.

**Cómo se corrigió** (`src/graphql/seguridad.ts`, `src/graphql/validacion.ts` y el SDL):

1. **Paginación con tope.** Las listas que crecen con los datos reciben `limit` (1 a 100, por defecto
   50) y `offset`. Fuera de rango responden `BAD_USER_INPUT` («El límite debe estar entre 1 y 100.»).
2. **Costo máximo por operación.** `pluginDeCosto` estima el costo en `didResolveOperation`, después de
   validar y **antes de ejecutar** cualquier resolver, y rechaza lo que supere `COSTO_MAXIMO = 10000`
   con `TOO_MANY_REQUESTS`:

```ts
const costo = calcularCosto(schema, document, operation, variables);
if (costo > COSTO_MAXIMO) {
  throw new GraphQLError(MENSAJE_COSTO, { extensions: { code: 'TOO_MANY_REQUESTS', http: { status: 400 } } });
}
```

El costo de un objeto es 1 + su selección; el de una lista con `limit`, n × (1 + su selección), con n
acotado a 1–100 (50 si no se indica); `Pedido.items` y `reportePorOrigen` cuentan 20. Los fragmentos
y los `limit` pasados por variables se cuentan igual. El mensaje es fijo: no dice el costo calculado
ni repite la operación.

**Antes y después:**

| Consulta | Antes | Después |
|---|---|---|
| `CaraSinLimit` (60 pedidos, 3 mesas) | 6 121 objetos, 133 KB | `TOO_MANY_REQUESTS`, 0 consultas SQL |
| `query Cara`: `pedidos(limit: 100) { mesa { pedidos(limit: 100) { items { producto { nombre } } } } }` | — (no existía `limit`) | costo 410 200 → rechazada |
| `Limite99` / `Limite100` | — | 9 999 se acepta / 10 200 se rechaza |
| `ColaBarra` (020) / `PanelAdmin` (021) / `CatalogoSitio` (019) | — | 4 200 / 370 / 100: se aceptan |

**Tests.** `tests/graphql/seguridad-costo.test.ts` (CA-1 a CA-8 y CA-15, CA-16: rechazo sin SQL,
límites exactos, variables, fragmentos, mutación cara que no crea el pedido, anónimo, HTTP 400, que el
front no se rechace y que la introspección pase), `tests/unit/costo.test.ts` (el cálculo de cada
operación de la tabla) y `tests/graphql/paginacion.test.ts`. Controles `GQL-11`, `GQL-12` y `GQL-12b`
en `npm run check:security`.

**Reflexión para un proyecto real.**

- El costo es una **estimación** antes de ejecutar, no una medición: si cambia el volumen de datos,
  hay que revisar los pesos (por ejemplo, el 20 asumido para `Pedido.items`). En producción conviene
  registrar el costo de cada operación para ajustar el límite con datos reales.
- Un límite por operación no frena a quien manda muchas operaciones baratas seguidas: se complementa
  con rate limit por cliente que descuente costo (presupuesto por minuto), no solo cantidad de
  peticiones.
- Con un front propio y conocido, otra opción más estricta es aceptar solo **operaciones persistidas**
  (una lista blanca de consultas por hash): el cliente no puede mandar consultas arbitrarias.
- Paginar con `offset` es simple pero se vuelve lento con tablas grandes; un proyecto real usaría
  paginación por cursor.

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

## Falla 30 — Autorización por campo ausente

- **Qué es**: `pedido(id)` es pública (un cliente sigue su pedido por id), pero desde ahí se puede
  navegar `pedido { mesa { pedidos } }`. `Mesa.pedidos` expone la cola de una mesa y es dato del
  personal. Sin control en ese resolver de campo, cualquier anónimo/cliente que conozca un id de
  pedido ve los pedidos de toda la mesa (la autorización de la query raíz no alcanza).
- **Cómo se observó**: con el servidor levantado (`npm run dev`) se creó un pedido en la mesa 3 y se
  consultó como anónimo:
  `query { pedido(id: "1") { id estado mesa { numero pedidos { id estado } } } }`. Antes del
  control devolvía la lista de pedidos de la mesa; el dato sensible se filtraba por la relación, no
  por la raíz.
- **Cómo se corrigió**: `src/graphql/resolvers/Mesa.ts` exige rol en el resolver del campo, antes de
  consultar la base:
  `requiereRol(contexto, 'barista', 'mozo', 'admin');` y recién después carga la lista (vía
  DataLoader). El error se propaga de forma estándar (campo no nulo → `mesa: null`) sin romper
  `pedido.id/estado`. La raíz `pedidos` y `cambiarEstadoPedido` mantienen su propio control
  (`src/graphql/resolvers/Query.ts:88-92`, `Mutation.ts`).
- **Qué test lo cubre**: `tests/graphql/seguridad-auth-campo.test.ts` (CA-1/2 anónimo-cliente →
  `UNAUTHENTICATED`/`FORBIDDEN` con `mesa: null` y sin ids filtrados; CA-3 barista/mozo/admin ven la
  cola; CA-4/5/6 raíz y mutación protegidas). Control estático `GQL-13` en
  `scripts/check-security.ts` (`npm run check:security`).
- **Qué cambiaría en producción**: modelar autorización por campo como regla por defecto (deny-by-default)
  sobre tipos sensibles, revisar también otras relaciones que cuelguen de tipos públicos, registrar
  intentos rechazados y agregar pruebas de acceso por rol para cada campo nuevo en CI.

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
