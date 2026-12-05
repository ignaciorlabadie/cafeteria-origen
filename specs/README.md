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
rama de implementación. El orden de commits y PRs está en
[`PLAN-DE-COMMITS.md`](../PLAN-DE-COMMITS.md).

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
| Costo máximo por operación | 1000 |
| Paginación | default 20, máximo 50 |
| Body de `/graphql` | 100 KB (102 400 bytes) |
| Fallos de login | 5 por IP + cuenta cada 15 minutos, contados por intento |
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
| `pedidos`, `cambiarEstadoPedido` | ❌ | ❌ | ✅ | ✅ | ✅ |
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
- El formateo de errores y la sanitización de sugerencias se implementan como **plugin de Apollo
  4** (`requestDidStart` → `willSendResponse`), no con la opción `formatError` de Apollo 3.
- El rechazo de CSRF y el de batching por `allowBatchedHttpRequests` no producen un arreglo
  `errors` por sí solos. CSRF queda documentado como HTTP 400 + mensaje de Apollo; batching usa un
  middleware que devuelve `BAD_USER_INPUT`.
- `probarConexion` usa `spawn` con `shell: false` y un runner inyectable; el flag es `-n` en
  Windows y `-c` en Linux/macOS. Los tests no ejecutan un ping real.
- `/_diagnostico` no se migra: 009 lo elimina por seguridad y 021 documenta la baja.
- La infraestructura E2E (`playwright.config.ts` y `tests/e2e/helpers.ts`) se crea en 001 porque el
  E2E de CSRF la necesita. `Mutation.sembrar` se implementa en 004, cuando ya existen mesas y
  pedidos. Así 001, 008, 010, 015 y 018 pueden quedar en verde sin depender de 019.

## Cobertura E2E

El PDF exige E2E para la cookie de sesión, `csrfPrevention`, el límite de tamaño, el batching, el
conteo de consultas del N+1 y al menos dos recorridos con `resetear` + `sembrar`. Se distribuye así:

| Requisito E2E | Spec | Archivo |
|---|---|---|
| CSRF de punta a punta | 001 | `tests/e2e/csrf.spec.ts` |
| Cookie de sesión | 008 | `tests/e2e/sesion.spec.ts` |
| Conteo de SQL del N+1 | 010 | `tests/e2e/n+1.spec.ts` |
| Batching rechazado | 015 | `tests/e2e/batching.spec.ts` |
| Límite de 100 KB | 018 | `tests/e2e/tamano.spec.ts` |
| Recorrido del cliente | 019 | `tests/e2e/cliente.spec.ts` |
| Recorrido de la barra | 020 | `tests/e2e/barra.spec.ts` |
| Recorrido del admin | 021 | `tests/e2e/admin.spec.ts` |

Los E2E de 001, 008, 010, 015 y 018 usan `tests/e2e/helpers.ts` y `resetear`; `sembrar` se
implementa en 004 y la usan 008, 010 y los tres recorridos del front. `playwright.config.ts` se crea
en 001 con `webServer`, `NODE_ENV=test` y `DB_DRIVER=pglite`, porque el E2E de CSRF lo necesita
antes de la Fase 4.

## Scripts de test

`package.json` hoy lista archivos concretos. La spec 001 actualiza los scripts para que la suite
nueva se ejecute de verdad:

- `test`: incluye `tests/graphql/**` además de los tests funcionales vigentes.
- `test:seguridad`: incluye `tests/seguridad-graphql/**`.
- `test:coverage`: corre toda la suite.
- `test:e2e`: Playwright, con `webServer` y base PGlite.

## Documentación de cierre

La spec 022-documentacion gobierna `SEGURIDAD-GRAPHQL.md`, `REST-VS-GRAPHQL.md`, `USO-DE-IA.md`,
`docs/sesiones/`, el esquema final y los ejemplos del README, el video y el E2E en CI.
