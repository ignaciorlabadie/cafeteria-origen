# Especificaciones — TP final GraphQL

Este directorio contiene las 22 especificaciones del TP final. Se escriben con Spec-Kit y se
aprueban en un PR **antes** de implementar. La plantilla común está en
[`_template/spec.md`](./_template/spec.md).

## Estado

| Fase | Specs | Estado |
|---|---|---|
| 1 · Contrato | 001-esquema-base | Borrador |
| 2 · Funcionalidades | 002 a 010 (008 antes de 007) | Borrador |
| 3 · Seguridad GraphQL | 011 a 018 | Borrador |
| 4 · Front | 019 a 021 | Borrador |
| 5 · Cierre | 022-documentacion | Borrador |

Ninguna spec está aprobada todavía. Este conjunto se revisa completo antes de abrir la primera
rama de implementación.

## Reglas de trabajo

1. Cada spec vive en `specs/NNN-nombre/spec.md`, con `plan.md` y `tasks.md` al lado.
2. Los criterios se numeran `CA-1`, `CA-2`, … y se escriben en Dado / Cuando / Entonces.
3. Cada `CA-n` tiene al menos un test cuyo nombre empieza con `CA-n:`.
4. El orden de commits es `spec:` → `test:` (rojo) → `feat:` (verde) → `refactor:`.
5. No se modifica un test para que pase. Si el test está mal, primero se corrige la spec en un
   commit propio.
6. La spec incluye el fragmento SDL, los errores con `extensions.code`, el diseño de
   resolvers/servicios/loaders/Zod y las tareas con su test.
7. Las specs no incluyen código de producción: el rojo y el verde van en commits posteriores.

## Códigos de error

| `extensions.code` | Cuándo |
|---|---|
| `BAD_USER_INPUT` | Entrada inválida, error de Zod, transición de estado inválida, producto o mesa inexistente al crear un pedido, cambio de rol propio, fecha o paginación inválida, error de parseo o validación de GraphQL. |
| `NOT_FOUND` | `pedido(id)` inexistente, usuario inexistente en `cambiarRol`, producto inexistente en el CRUD de administración. |
| `UNAUTHENTICATED` | La operación exige sesión y no hay una. También credenciales de login inválidas, con mensaje genérico. |
| `FORBIDDEN` | Hay sesión pero el rol no alcanza, incluida la autorización por campo. |
| `TOO_MANY_REQUESTS` | Se superó el límite de alias, profundidad, costo, tamaño del body o intentos de login. |
| `INTERNAL_SERVER_ERROR` | Error no previsto. Mensaje genérico, sin stack, SQL ni detalles internos. |

Un error esperado de los cinco primeros códigos nunca puede terminar como `INTERNAL_SERVER_ERROR`.
Los mensajes están en castellano, son aptos para mostrar al cliente y no reflejan la entrada sin
escapar.

## Límites acordados

| Control | Valor |
|---|---|
| Profundidad máxima | 6 |
| Alias por operación | 10 |
| Costo máximo por operación | 5000 (las listas anidadas multiplican; ver 014) |
| Paginación | default 20, máximo 50 (`productos`, `pedidos`, `Mesa.pedidos`, `resenas`, `usuarios`, `reportePorOrigen`) |
| Body de `/graphql` | 100 KB (102 400 bytes) |
| Fallos de login | 5 por cuenta y 20 por IP cada 15 minutos, contados por intento |
| Sesión | 15 minutos de inactividad, 8 horas absolutas |
| Imágenes | PNG/JPG/JPEG/WebP, 2 MB, magic number y nombre generado |

## Matriz de autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `productos`, `producto`, `mesas` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `pedido(id)`, `Pedido.items`, `Pedido.total`, `Pedido.mesa` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `Mesa.pedidos` | ❌ | ❌ | ✅ | ✅ | ✅ |
| `resenas` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `yo` | `null` | ✅ | ✅ | ✅ | ✅ |
| `login` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `crearPedido` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `crearResena` | ❌ | ✅ | ✅ | ✅ | ✅ |
| `logout` | ✅ (idempotente) | ✅ | ✅ | ✅ | ✅ |
| `pedidos` | ❌ | ❌ | ✅ | ✅ | ✅ |
| `cambiarEstadoPedido` | ❌ | ❌ | ❌ | ✅ | ✅ |
| `usuarios`, `cambiarRol`, `reportePorOrigen`, los cinco reportes del panel y `probarConexion` | ❌ | ❌ | ❌ | ❌ | ✅ |
| CRUD de productos y `cambiarContrasena` | ❌ | ❌ | ❌ | ❌ | ✅ |

`crearPedido` es público porque el cliente puede pedir sin registrarse. `Pedido.mesa` es público y
solo expone `id`, `numero` y los pedidos que el rol pueda ver; `Mesa.pedidos` exige personal.

## Decisiones cerradas

- Batching deshabilitado (falla 29): middleware que rechaza arreglos antes de Apollo y
  `allowBatchedHttpRequests: false` como segunda barrera.
- El CRUD de productos, el cambio de contraseña y **los cinco reportes del panel** se agregan en
  009 para que `admin.html` funcione igual que antes.
- `reportePorOrigen` acepta `mesaId` opcional para cubrir el cruce origen–mesa–fecha del PDF
  narrativo, sin cambiar el tipo `ReporteOrigen`.
- La lista de mesas (`mesas`) se agrega en 004 porque el front necesita elegir `mesaId`.
- La paginación (`limit`/`offset`) se agrega en 014, aunque no esté en el SDL de referencia del
  PDF, porque la falla 28 la exige.
- `pedido(id)` inexistente devuelve `NOT_FOUND`; `producto(id)` inexistente devuelve `null`,
  porque la funcionalidad 2 lo pide explícitamente. La tabla genérica de errores se interpreta a
  favor de la regla específica.
- Las credenciales inválidas de login devuelven `UNAUTHENTICATED` con el mismo mensaje para
  usuario inexistente y contraseña errónea.
- La ruta REST de imágenes pasa a `POST /api/admin/imagenes`; se conservan las validaciones del
  TP4. Solo quedan `/api/salud` y esa ruta como REST al final del TP.
- El retiro de las rutas REST restantes se hace en 019, cuando el front ya no las usa y la
  batería de seguridad está migrada. En 019 también se elimina la columna transitoria
  `pedidos.mesa`.
- 008-sesion se implementa antes de 007-resenas porque `crearResena` exige sesión.
- El formateo de errores usa la opción **`formatError(formattedError, error)` de Apollo Server 4**
  (existe en la v4 y la pide el PDF), definida en `src/graphql/seguridad.ts`. Ahí se mapean los
  códigos, se oculta el stack y, en producción, se sanitizan las sugerencias (017).
- `exigirSesion` y `exigirRol` se crean en 001 (`src/graphql/seguridad.ts`) con la firma
  `exigirRol(contexto, ...roles: Rol[])`, usando el enum `Rol` en mayúsculas. El contexto mapea el
  rol de la base (`'admin'`, `'barista'`, …) al enum. 006, 007 y 009 lo usan; 016 agrega el test de
  la matriz completa y GQL-06.
- **CSRF en `/graphql`:** `verificarCsrf` del TP4 (double-submit) es global y exigiría
  `X-CSRF-Token` a todo POST con sesión. Se **exceptúa `/graphql`** de ese middleware y la falla 8
  queda cubierta, como dice el PDF, por `csrfPrevention` de Apollo + cookie `SameSite=Lax` + el
  chequeo de `Origin`, que se conserva para `/graphql`. El double-submit sigue en la subida de
  imágenes (`POST /api/admin/imagenes`).
- El rechazo de CSRF de Apollo es HTTP 400 con texto en inglés, previo a GraphQL: no produce
  `errors` ni `extensions.code` y se documenta como excepción. El batching usa un middleware que
  devuelve `BAD_USER_INPUT`.
- `cambiarEstadoPedido` es solo BARISTA y ADMIN, como dice el comentario del SDL del PDF. `pedidos`
  sí incluye MOZO.
- Las fallas que Apollo 4 ya previene por defecto (introspección en producción, batching apagado,
  landing en producción) se fijan **explícitamente** en el código. Para "observarlas a mano", como
  pide el PDF, cada spec de seguridad describe cómo reproducirlas en una rama local (forzando el
  valor inseguro) antes de corregir.
- `probarConexion` usa `spawn` con `shell: false` y un runner inyectable; el flag es `-n` en
  Windows y `-c` en Linux/macOS. Los tests no ejecutan un ping real.
- `/_diagnostico` no se migra: 009 lo elimina por seguridad y 021 documenta la baja.
- `Mutation.resetear` y `Mutation.sembrar` se declaran en 001 y `sembrar` se completa en 004,
  cuando ya existen mesas y pedidos. `playwright.config.ts` y `tests/e2e/helpers.ts` se crean en
  019, que es la primera spec con un recorrido E2E.
- La paginación del catálogo se aplica **después** de filtrar por `precioMax` (que se calcula con
  `calcularPrecio()` en el servicio), para que las páginas sean correctas sin duplicar la fórmula en
  SQL.
- La migración de la batería de seguridad del TP4 (fallas 1–24) tiene dueño: 019, con el mapeo
  falla por falla hacia `tests/seguridad-graphql/tp4/**`.

## Cobertura de integración HTTP y E2E

El PDF ubica la cookie de sesión, `csrfPrevention`, el límite de tamaño, el batching y el conteo de
consultas del N+1 en el nivel **Integración HTTP (Vitest + Supertest contra `POST /graphql`)**. En
E2E (Playwright) exige **al menos dos recorridos** con la API real y `resetear` + `sembrar` antes de
cada test.

| Requisito | Nivel | Spec | Archivo |
|---|---|---|---|
| `csrfPrevention` de punta a punta | Integración HTTP | 001 | `tests/graphql/http/csrf.test.ts` |
| Cookie de sesión de punta a punta | Integración HTTP | 008 | `tests/graphql/http/sesion.test.ts` |
| Conteo de SQL del N+1 | Integración HTTP | 010 | `tests/graphql/http/n+1.test.ts` |
| Batching rechazado | Integración HTTP | 015 | `tests/graphql/http/batching.test.ts` |
| Límite de 100 KB | Integración HTTP | 018 | `tests/graphql/http/tamano.test.ts` |
| Recorrido del cliente | E2E | 019 | `tests/e2e/cliente.spec.ts` |
| Recorrido de la barra | E2E | 020 | `tests/e2e/barra.spec.ts` |
| Recorrido del admin (extra) | E2E | 021 | `tests/e2e/admin.spec.ts` |

Los tests de integración HTTP corren dentro de `npm test`, sin Docker y en el mismo proceso, así
que pueden leer `contarConsultas()` sin exponer el contador.

## Scripts de test

`package.json` hoy lista archivos concretos. La spec 001 actualiza los scripts para que la suite
nueva se ejecute de verdad:

- `test`: incluye `tests/graphql/**` además de los tests funcionales vigentes.
- `test:seguridad`: incluye `tests/seguridad-graphql/**`.
- `test:coverage`: corre toda la suite.
- `test:e2e`: Playwright, con `webServer` y base PGlite (configuración creada en 019).

## Documentación de cierre

La spec 022-documentacion gobierna `SEGURIDAD-GRAPHQL.md`, `REST-VS-GRAPHQL.md`, `USO-DE-IA.md`,
`docs/sesiones/`, el esquema final y los ejemplos del README, el video y el E2E en CI.

> **Antes de empezar 019:** medir con DevTools la pantalla de pedidos con el REST del TP4 y
> registrarlo en `REST-VS-GRAPHQL.md` (tarea adelantada de 022). 019 retira el REST y esa medición
> ya no se puede tomar después.
