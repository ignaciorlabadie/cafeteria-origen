# Uso de IA — bitácora

Registro de lo que se le pidió al agente, qué devolvió, qué estaba mal o era inseguro, cómo se
detectó y cómo se corrigió. Se completa **durante** el TP, no al final. El enunciado pide al menos 5
entradas, y al menos 2 sobre las fallas 25 a 32.

> Las entradas 1 a 5 las redactó el agente (Claude Code) como borrador a partir de lo que pasó en
> las sesiones de la Fase 0 y la spec 001. **El grupo tiene que revisarlas, corregirlas y agregar su
> propia mirada crítica** antes de la entrega.

| # | Fecha | Integrante · agente | Spec / fase | Tema |
|---|---|---|---|---|
| 1 | 07/12 | Ignacio · Claude Code | Fase 0 | Dependencia de test dentro de `src/` (falso positivo de CMD-01) |
| 2 | 07/12 | Ignacio · Claude Code | Fase 0 | La base de test corría como superusuario (falla 24) |
| 3 | 07/12 | Ignacio · Claude Code | Fase 0 | Tests que no corrían dentro del contenedor |
| 4 | 07/12 | Ignacio · Claude Code | 001 | SDL vacío por finales de línea CRLF |
| 5 | 07/12 | Ignacio · Claude Code | 001 | Un test que agregaba un requisito que la spec no tenía |
| 6 | 07/12 | Ignacio · Claude Code | 001 → 015 (falla 29) | `formatError` trataba un error del cliente como error interno |
| 7 | 07/12 | Ignacio · Claude Code | 013 (falla 27) | Expresión regular rota al generar código con un script |
| 8 | 07/12 | Ignacio · Claude Code | 001 → 017 (fallas 5–7 y 31) | `formatError` dejaba pasar mensajes que repiten la entrada |
| 9 | 11/12 | Ignacio · Claude Code | 023 (opcional) | Tests en rojo que no compilaban, y un amend que metió código en el commit del test |
| 10 | 12/12 | Juan · OpenCode | 006 | `Mesa.ts` perdió el import de `MesaResolvers` al reemplazar imports |
| 11 | 12/12 | Juan · OpenCode | 006 (SQLI-01) | `listarFilas` interpolaba el `WHERE` en SQL; lo detectó `check:security` |
| 12 | 12/12 | Ignacio · Claude Code | 019 | La spec del front dejaba que el carrito calculara el total |
| 13 | 12/12 | Ignacio · Claude Code | 019 | Un criterio que el código viejo ya cumplía (test que pasaba en rojo) |
| 14 | 13/12 | Juan · OpenCode | 010 | El resolver pasó al loader pero quedó un import muerto |
| 15 | 15/12 | Juan · OpenCode | 016 (falla 30) | ID de control duplicado y sin rojo honesto |
| 16 | 15/12 | Juan · OpenCode | 020 | Medición bloqueada por el login REST del panel |
| 17 | 16/12 | Ignacio · Claude Code | 022 | Tests E2E mergeados como verdes que nunca habían pasado |
| 18 | 16/12 | Ignacio · Claude Code | 019 ↔ 022 | Dos specs que se contradecían (`operationName`) |
| 19 | 16/12 | Ignacio · Claude Code | 020 | La barra borraba el mensaje de error antes de que se viera |
| 20 | 16/12 | Ignacio · Claude Code | 014 (falla 28) | Evidencia equivocada para la reflexión de la falla 28 |
| 21 | 16/12 | Ignacio · Claude Code | 021 | Un test E2E dejaba la base sucia y rompía otro test |
| 22 | 16/12 | Ignacio · Claude Code | 022 | Un commit de spec sin el cambio del plan |
| 23 | 16/12 | Ignacio · Claude Code | 022 / 023 | Un test laxo escondía que el menú de mesa pedía los productos dos veces |
| 24 | 17/12 | Ignacio · Claude Code | 021 | Spec, rojo y verde en la misma rama, sin PR de spec aprobado antes |
| 25 | 17/12 | Ignacio · Claude Code | 015 (falla 29) | Un criterio de seguridad quedó como `test.todo` después de que se pudo probar |
---

## 1. Dependencia de test dentro de `src/`

- **Qué se pidió**: que `npm test` corra sin Docker con una base en memoria (PGlite).
- **Qué devolvió**: puso el driver de PGlite dentro de `src/db.ts`, elegido según `NODE_ENV=test`.
- **Qué estaba mal**: código de producción importando una `devDependency`, y el método `exec()` de
  PGlite hizo saltar el control **CMD-01** del checklist («no se ejecutan comandos con la entrada del
  usuario»), que busca `exec(` en `src/`.
- **Cómo se detectó**: `npm run check:security` pasó de 37/37 a 36/37.
- **Cómo se corrigió**: en lugar de cambiar la expresión del checklist para que pase (que habría sido
  debilitar un control de seguridad), se movió el driver a `tests/setup/pglite.ts` y `src/db.ts`
  expone `usarDriver()` para inyectarlo. Volvió a 37/37.
- **Aprendizaje**: cuando un control de seguridad falla, primero hay que preguntarse si el código está
  en el lugar correcto, no ajustar el control.

## 2. La base de test corría como superusuario (falla 24)

- **Qué se pidió**: la misma migración a PGlite.
- **Qué devolvió**: una base PGlite con el usuario por defecto, `postgres`.
- **Qué estaba mal**: `postgres` es superusuario; en Docker la app usa `origen_app` con permisos
  mínimos. Los tests dejaban de reflejar la corrección de la falla 24 del TP4.
- **Cómo se detectó**: el test de seguridad «la aplicación NO se conecta con un superusuario» quedó
  en rojo.
- **Cómo se corrigió**: sin tocar el test, la base de test crea el rol `origen_app` con los mismos
  permisos que `docker/initdb/02-usuario-aplicacion.sql` y opera con `SET ROLE origen_app`.

## 3. Tests que no corrían dentro del contenedor

- **Qué se pidió**: que la suite de Vitest también corra en Docker.
- **Qué devolvió**: la configuración de Vitest sin revisar el contenedor.
- **Qué estaba mal**: (a) el contenedor corre como `node` sin permiso de escritura en `/app` y Vite
  escribe un archivo temporal junto a la config; (b) faltaban el esquema SQL y, en la spec 001, la
  carpeta `specs/` que lee el test de CA-2.
- **Cómo se detectó**: corriendo `npm test` con `docker compose exec`: `EACCES` y `ENOENT`.
- **Cómo se corrigió**: `--configLoader runner`, `COPY docker/initdb` y montajes de solo lectura en
  `docker-compose.yml`.
- **Aprendizaje**: «en verde en mi máquina» no alcanza; hay que verificar en el mismo entorno en que
  corre la app.

## 4. SDL vacío por finales de línea CRLF

- **Qué se pidió**: copiar el SDL de `spec.md` a `src/graphql/schema.graphql` (T003).
- **Qué devolvió**: un script que extraía el bloque con una expresión regular que esperaba `\n`.
- **Qué estaba mal**: en Windows, Git convierte los archivos a CRLF al hacer checkout; la expresión no
  encontraba el bloque y escribió `undefined` en el esquema.
- **Cómo se detectó**: revisando el archivo generado antes de commitear.
- **Cómo se corrigió**: se normalizan los finales de línea antes de buscar, también en el test de
  CA-2, que lee el SDL desde la spec.

## 5. Un test que agregaba un requisito que la spec no tenía

- **Qué se pidió**: los tests de CA-11 a CA-13 (`formatError`).
- **Qué devolvió**: además de los tests pedidos, uno que verificaba que un error esperado **no** se
  registre en el log.
- **Qué estaba mal**: ese comportamiento no figura en ningún criterio de la spec. Un test sin criterio
  rompe la trazabilidad spec → test y mete un requisito por la puerta de atrás.
- **Cómo se detectó**: revisión de los tests contra la tabla de cobertura de `tasks.md` antes del
  commit en rojo.
- **Cómo se corrigió**: se quitó el test. Si el grupo quiere ese comportamiento, primero se agrega a
  la spec como criterio nuevo.

## 6. `formatError` trataba un error del cliente como error interno

- **Qué se pidió**: en la 001, un `formatError` con lista blanca de códigos: los esperados pasan, el
  resto se oculta como `INTERNAL_SERVER_ERROR`.
- **Qué devolvió**: una lista blanca con los cinco códigos del dominio más
  `GRAPHQL_PARSE_FAILED`, `GRAPHQL_VALIDATION_FAILED` y `BAD_REQUEST`.
- **Qué estaba mal**: faltaba `OPERATION_RESOLUTION_FAILURE`, el código que usa Apollo cuando el
  documento tiene varias operaciones y no se indica `operationName`. Un error del cliente se
  registraba en el log como «error inesperado» y el cliente recibía «Error interno del servidor.».
  No filtraba datos (falló hacia el lado seguro), pero confunde al cliente, ensucia el log y esconde
  errores reales entre falsos.
- **Cómo se detectó**: al escribir la spec 015 (falla 29), midiendo con `curl` contra la app en
  Docker los casos límite del batching: `query A … query B …` sin `operationName`.
- **Cómo se corrigió**: se agregó como CA-5 de la 015 en un commit propio
  (`spec: 015 corregir CA-5`). El test en rojo verifica el 400, el código `BAD_REQUEST`, el mensaje
  en castellano y que no se llame a `console.error`. En `formatError`, `ERRORES_DE_PETICION`
  convierte ese código en `BAD_REQUEST` con mensaje propio, sin sumar códigos de Apollo a la lista
  blanca.

## 7. Expresión regular rota al generar código con un script

- **Qué se pidió**: implementar la spec 013 (traducir el mensaje de `graphql-depth-limit`).
- **Qué devolvió**: el agente escribió el cambio con un script de Node dentro de un heredoc de bash, y
  la barra de `/exceeds maximum operation depth of \d+$/` se perdió: quedó `d+`.
- **Qué estaba mal**: la expresión ya no coincidía con el mensaje real, así que el error se enviaba
  sin traducir y con el nombre de la operación del cliente (contra FR-003 de la spec).
- **Cómo se detectó**: por el test. CA-1 (que compara el mensaje exacto) siguió en rojo después de la
  implementación; el agente miró el diff en lugar de asumir que estaba bien.
- **Cómo se corrigió**: se corrigió la expresión con una edición directa del archivo antes del commit
  verde. Al escribir esta misma entrada con el mismo método, la barra volvió a perderse; se corrigió
  igual. Lección: un test que compara el mensaje exacto atrapa lo que un `toContain` o una revisión
  rápida dejan pasar, y el texto con barras invertidas se edita directamente, no dentro de un heredoc.

## 8. `formatError` dejaba pasar mensajes que repiten la entrada (fallas 5–7 y 31)

- **Qué se pidió**: en la 001, que los errores esperados (`BAD_USER_INPUT`, etc.) lleguen al cliente
  con su mensaje y su código.
- **Qué devolvió**: una lista blanca por **código**: todo error con un código esperado pasaba con su
  mensaje original.
- **Qué estaba mal**: Apollo y graphql también usan esos códigos para sus propios errores de
  coerción, y esos mensajes repiten el valor que mandó el cliente, en inglés. Medido el 07/12 en
  Docker:

  ```text
  Variable "$f" got invalid value "<b>X</b>" at "f.tipo"; Value "<b>X</b>" does not exist in "TipoProducto" enum.
  Int cannot represent non-integer value: "<img src=x onerror=alert(1)>"
  ```

  Viola la regla del TP4 de no reflejar la entrada (fallas 5–7). No era explotable con nuestro front
  (muestra los mensajes con `textContent`), pero sí con cualquier cliente que use `innerHTML`.
  Además, en producción los errores de validación sugerían nombres del esquema («Did you mean…?»,
  falla 31) aunque la introspección estuviera cerrada.
- **Cómo se detectó**: midiendo con `curl` contra la app en Docker, con valores con HTML, antes de
  escribir la spec 017. El agente lo anotó como pendiente en lugar de corregirlo sin spec.
- **Cómo se corrigió**: spec 017 (CA-6 a CA-8). `formatError` pasó a ser
  `crearFormatError(entorno)` y decide el mensaje por código **y** contenido: los errores de coerción
  de variables (`BAD_USER_INPUT` sin `path`, que solo genera Apollo) y de literales responden un
  mensaje fijo en todos los entornos; los `BAD_USER_INPUT` de los resolvers (con `path`) conservan el
  suyo. Lección: una lista blanca por código no alcanza cuando el código lo comparten la librería y
  nuestro dominio.


## 9. Tests en rojo que no compilaban, y un amend que metió código en el commit del test

- **Qué se pidió**: implementar la spec 023 (menú de mesa React del TP3 migrado a GraphQL) con el
  ciclo `spec` → `chore` (import) → `test (rojo)` → `feat (verde)`.
- **Qué devolvió**: el commit rojo con 33 tests fallando por las razones correctas (faltaban
  `consultar` y las operaciones). Pero el helper de MSW `errorGraphql` devolvía un tipo demasiado
  amplio (`HttpResponse<JsonBodyType>`), y TypeScript lo rechazaba en 11 lugares de los tests.
- **Qué estaba mal**: Vitest no chequea tipos, así que los tests corrían, pero `npm run build`
  (`tsc -b` estricto, que incluye `src/test`) fallaba. Al corregirlo, el agente hizo `git commit
  --amend` sobre el rojo y se coló el borrado de `src/schemas/error.ts`, que había quedado en
  *staging* desde antes y es código de la implementación. Eso rompía la regla 2 de `AGENTS.md`: el
  test en rojo y el código no van en el mismo commit.
- **Cómo se detectó**: el tipo, al correr `npm run build` antes del commit verde. El archivo que no
  correspondía, al revisar `git show --stat` del commit corregido: aparecía un archivo fuera de
  `src/test/`.
- **Cómo se corrigió**: se tipó el cuerpo del helper (`HttpResponse.json<CuerpoError>`) sin tocar
  ninguna aserción, y como el rojo todavía no se había subido, se agregó a ese commit. Después se
  restauró `error.ts` en el rojo y el borrado pasó al verde. Se verificó que el rojo toca solo
  archivos de `src/test/`. Lección: el rojo también tiene que compilar, así que `tsc` va antes
  del commit del test. Y antes de un `--amend` hay que mirar qué hay en *staging*.

## 10. `Mesa.ts` perdió el import de `MesaResolvers`

- **Qué se pidió**: implementar `Mesa.pedidos` de la spec 006 con control de rol.
- **Qué devolvió**: reemplazó las dos primeras líneas de `Mesa.ts` por los imports de
  `pedidos.service` y `requiereRol`, pero la línea 2 era el
  `import type { MesaResolvers } from '../generated/tipos';`, así que lo borró.
- **Qué estaba mal**: `tsc --noEmit` no encontraba `MesaResolvers` y marcaba `mesa`, `estado` y
  `contexto` como `any` implícitos. Vitest no chequea tipos, así que los tests podían pasar igual.
- **Cómo se detectó**: `npm run typecheck` (TS2304 y TS7006/TS7031 en
  `src/graphql/resolvers/Mesa.ts`).
- **Cómo se corrigió**: se restauró el import de tipo y `npm run typecheck` volvió a pasar.
  Lección: al reemplazar imports por líneas, revisar que no se pierdan los type imports que usa el
  archivo.

## 11. `listarFilas` interpolaba el `WHERE` en SQL

- **Qué se pidió**: implementar `pedidos(mesaId, estado)` de la spec 006 con filtros opcionales y SQL
  parametrizado.
- **Qué devolvió**: armó las condiciones con `$1`/`$2` y después metió `WHERE ${where}` dentro del
  template del `SELECT`. Los valores seguían yendo por parámetros.
- **Qué estaba mal**: aunque los valores estaban parametrizados, el checklist `SQLI-01` prohíbe
  cualquier `${...}` dentro de una consulta SQL. Además, la construcción dinámica del `WHERE` deja
  la puerta abierta a que un cambio futuro termine concatenando entrada. Falló en
  `src/services/pedidos.service.ts:264`.
- **Cómo se detectó**: `npm run check:security` → `SQLI-01` en rojo (47/48).
- **Cómo se corrigió**: se reemplazó el `WHERE` dinámico por uno estático con parámetros que aceptan
  `NULL`:
  ```sql
  WHERE ($1::int IS NULL OR p.mesa_id = $1)
    AND ($2::text[] IS NULL OR p.estado = ANY($2::text[]))
  Se pasan [mesaId, estado === null ? null : internos(estado)]. check:security volvió a 48/48 y
  los tests siguieron en verde. Lección: si el checklist prohíbe interpolación, no alcanza con
  parametrizar los valores; la consulta tiene que quedar estática.

## 12. La spec del front dejaba que el carrito calculara el total

- **Qué se pidió**: escribir la spec 019 (cliente `graphql.js` y migración de `app.js`).
- **Qué devolvió**: una spec con FR-008 («el sitio no recalcula precios») y la fila «IV · Dominio,
  el front no recalcula» en el plan, pero sin ninguna tarea que tocara el carrito. El `app.js` del
  TP4 calcula `precio × cantidad` y suma un total en `renderCarrito`, y la spec lo dejaba igual.
- **Qué estaba mal**: contradecía el principio IV de la constitución («ni la API ni el front
  recalculan precios ni totales»). Se habría implementado un front que declara cumplir la regla y no
  la cumple.
- **Cómo se detectó**: revisión con `/speckit-analyze` antes del PR de la spec (hallazgo C1, crítico):
  FR-008 sin tareas y en conflicto con el código existente.
- **Cómo se corrigió**: commit `spec: 019 ajustes del análisis`. Se agregó el CA-15 (el carrito
  muestra precio unitario y cantidad, sin subtotales ni total; el total sale de `crearPedido`) con un
  test estático en `tests/front-sitio.test.ts`. Lección: un requisito que no tiene tarea ni test no
  está cubierto, aunque el plan diga que se cumple.

## 13. Un criterio de la spec que el código viejo ya cumplía (test que pasaba en rojo)

- **Qué se pidió**: escribir los tests en rojo de la 019.
- **Qué devolvió**: el test de CA-9 «`app.js` no contiene `/api/`» **pasó** contra el `app.js` del
  TP4, que todavía usa REST.
- **Qué estaba mal**: el `app.js` viejo arma las URLs con `var API = '/api'` y `API + '/productos'`,
  así que el texto `/api/` nunca aparece. El criterio, tal como lo había redactado el agente en la
  spec, no detectaba el uso de REST.
- **Cómo se detectó**: al correr el rojo: 20 fallando y 1 pasando. Un test nuevo que pasa antes de
  implementar es una señal de que no prueba lo que dice.
- **Cómo se corrigió**: siguiendo AGENTS.md, primero `spec: 019 corregir CA-9` (prohíbe `/api`) y
  recién después el test; el rojo quedó en 21/21. Lección: confirmar que **cada** test del rojo
  falla, no solo que la suite falla.
---

## 14. El resolver pasó al loader pero quedó un import muerto (`itemsDe`)

- **Qué se pidió**: en la 010, cambiar `Pedido.items` para que use
  `contexto.loaders.itemsPorPedido` y reemplazar `itemsDe()` de `pedidos.service.ts` por las
  funciones de lote `itemsDePedidos()` y `pedidosDeMesas()`.
- **Qué devolvió**: actualizó el resolver de `Pedido.items` y borró `itemsDe()` del servicio, pero
  dejó `itemsDe` en el `import` de `src/graphql/resolvers/Pedido.ts:1`
  (`import { estadoPublico, itemsDe } ...`).
- **Qué estaba mal**: `itemsDe` ya no se exporta, así que `tsc` falla con
  `TS2305: Module '"../../services/pedidos.service"' has no exported member 'itemsDe'`. Los tests
  no lo detectaban porque Vitest/esbuild transpila sin chequear tipos: la suite daba 194/194 en
  verde con el error de compilación presente.
- **Cómo se detectó**: `npm run typecheck` en el paso de verificación del verde (TS2305 en
  `src/graphql/resolvers/Pedido.ts:1`).
- **Cómo se corrigió**: se quitó `itemsDe` del import (queda solo `estadoPublico`); el cambio quedó
  dentro del commit `feat: 010 dataloader (verde)`. `npm run typecheck`, `npm run test:seguridad`,
  `npm run check:security` y `npm test` (194/194) en verde.
- **Lección**: los tests no prueban que compile. Al reemplazar o borrar una función hay que buscar
  todos sus usos (`grep`) y correr `npm run typecheck` antes de dar el verde; el runner transpila
  sin validar tipos.  
---

## 15. Spec 016 con ID de control duplicado y sin rojo honesto por guard ya implementado

- **Qué se pidió**: implementar la 016 (autorización por campo, falla 30) con el test de seguridad y
  el control estático que pedía la spec.
- **Qué devolvió**: la spec/plan/tasks indicaban agregar el control `GQL-09` para `Mesa.pedidos`; además,
  al escribir los tests CA-1..CA-6 todo daba verde de entrada.
- **Qué estaba mal**: `GQL-09` ya estaba ocupado por la falla 26 (límite de alias) en
  `scripts/check-security.ts` y también existían `GQL-10/11/12/12b`, así que reutilizar `GQL-09`
  rompía la convención del checklist. Por otro lado, la 006 ya había dejado
  `requiereRol` en `src/graphql/resolvers/Mesa.ts`, por lo que los tests de resolver pasaban desde el
  inicio y `npm run check:security` no quedaba en rojo por “falta de control” (solo evalúa los
  controles listados).
- **Cómo se detectó**: revisión de `scripts/check-security.ts` antes de implementar (IDs ya usados) y
  al correr `npm run test:seguridad`/`npm run check:security`: todo verde sin haber agregado el
  control nuevo.
- **Cómo se corrigió**: primero `spec: 016 corregir CA-7` (renombrar `GQL-09` → `GQL-13` en
  spec/plan/tasks). El rojo se expresó con CA-7 (un test que exige `id: 'GQL-13'` en
  `scripts/check-security.ts`), que falla mientras el control no existe; en `feat: 016 auth campo
  (verde)` se agregó el bloque `GQL-13` y `check:security` volvió a pasar (incluyendo el control).
  También se eliminó un duplicado de `seguridad-auth-campo.test.ts` en el script `test:seguridad`.
---

  ## 16. Medición de la 020 bloqueada por login del panel en REST inexistente

- **Qué se pidió**: levantar `barra.html` para verificar la cola y tomar la medición DevTools
  pedida por la spec 020 (`REST-VS-GRAPHQL.md`).
- **Qué devolvió**: al intentar iniciar sesión desde `/admin.html` (usuario `barista`), la pantalla
  mostró `No pudimos iniciar sesión: Ruta no encontrada.`
- **Qué estaba mal**: `src/public/js/admin.js` sigue autenticando por REST (`POST /api/auth/login`),
  pero esa ruta ya no existe en el servidor migrado a GraphQL; el handler de errores responde 404
  "Ruta no encontrada". No era un problema de credenciales.
- **Cómo se detectó**: al probar el login en `/admin.html` durante la verificación manual de la 020;
  se confirmó revisando `admin.js` (usa `postJSON('/auth/login', ...)`) y que no hay ruta
  `/api/auth/login` en el backend.
- **Cómo se corrigió**: se inició sesión en `/` (el formulario del sitio, que usa la mutación GraphQL
  `login` y deja la cookie de sesión) y luego se abrió `/barra.html` para medir. Queda pendiente
  migrar el login de `admin.js` a GraphQL (spec 021). **Resuelto en la spec 021** (panel admin sobre GraphQL).

---

## 17. Tests E2E mergeados como verdes que nunca habían pasado (spec 022)

- **Qué se pidió**: los recorridos E2E de la 022 (cliente que envía un pedido y barista que lo pasa a
  `LISTO`), con su commit en rojo y su commit en verde.
- **Qué devolvió**: `e2e/` con cinco tests que fallaban y el recorrido de la barista (CA-7, CA-8 y
  los cuatro heredados de la 020) como `test.fixme` con `expect(true).toBe(true)`. Se mergeó en #49
  como «verde».
- **Qué estaba mal**: CA-4 esperaba un espacio común donde `es-AR` pone U+00A0; 019 CA-13 comparaba
  dos `Promise` (faltaba `await`); 019 CA-14 usaba la contraseña `'cliente'` porque el proceso de
  los tests no recibe el `env` del servidor; CA-5 y CA-6 buscaban `operationName` en el cuerpo (ver
  entrada 18). Además `npm run test:e2e` no arrancaba en Windows (`NODE_ENV=test node …` es sintaxis
  de sh). El recorrido obligatorio del enunciado no existía.
- **Cómo se detectó**: al correr `npm run test:e2e` el 16/12 para revisar qué faltaba del TP. La CI
  no corre los E2E, así que nada lo había frenado.
- **Cómo se corrigió**: rama `fix/022-e2e`, en el orden de `AGENTS.md`: `spec: 022 corregir CA-1,
  CA-4, CA-5 y CA-6`, después los tests (con el recorrido de la barista implementado de verdad) y
  después el código. Quedó 16/16. Lección: un test marcado `fixme` no es un test, y «verde» tiene que
  significar que se corrió la suite completa.

## 18. Dos specs que se contradecían: `operationName` (019 CA-1 contra 022 CA-5)

- **Qué se pidió**: corregir los E2E de la 022 que buscaban la operación por `operationName`.
- **Qué devolvió**: el camino directo era agregar `operationName` al cuerpo en `graphql.js`.
- **Qué estaba mal**: la 019 CA-1 fija que el cuerpo es exactamente `{ query, variables }`, y su test
  unitario lo verifica con `toEqual`. Cambiar `graphql.js` rompía un criterio aprobado para cumplir
  otro.
- **Cómo se detectó**: revisión de la spec 019 y de `tests/unit/graphql-cliente.test.ts` antes de
  tocar el código.
- **Cómo se corrigió**: se corrigió la spec más nueva (022 CA-5 y CA-6): el nombre se lee del texto de
  la query (`mutation CrearPedido(…)`), como hacen MSW y los logs. `capturarOperaciones` usa
  `nombreDeOperacion`. La 019 no cambió.

## 19. La barra borraba el mensaje de error antes de que se viera (020 CA-7)

- **Qué se pidió**: la cola de la barra (020): ante una transición inválida, mostrar el `message` en
  `#barra-feedback` y refrescar la cola.
- **Qué devolvió**: `avanzar` mostraba el error y llamaba a `cargarCola()`, que al terminar bien
  ejecutaba `limpiarFeedback()`.
- **Qué estaba mal**: el mensaje se borraba en milisegundos; el usuario nunca lo veía. Lo mismo pasaba
  con «Pedido actualizado.».
- **Cómo se detectó**: el E2E de 020 CA-7, al implementarlo de verdad (antes era `fixme`): el feedback
  estaba vacío.
- **Cómo se corrigió**: `cargarCola(conservarAviso)`: el refresco que sigue a una mutación conserva el
  aviso; el del polling lo sigue limpiando. Commit `feat: 022 … (verde)`.

## 20. Evidencia equivocada para la falla 28: la «query Cara» no validaba en el commit viejo

- **Qué se pidió**: escribir la reflexión de la falla 28 en `SEGURIDAD-GRAPHQL.md`, con cómo se
  observó la falla antes de corregirla.
- **Qué devolvió**: el agente corrió los tests de la 014 sobre el commit en rojo (`7fef301`) para
  mostrar el «antes»; fallaban 7 de 11.
- **Qué estaba mal**: fallaban por `GRAPHQL_VALIDATION_FAILED`: en ese commit el esquema todavía no
  tenía el argumento `limit`, así que `query Cara` ni siquiera se ejecutaba. Usar eso como «la
  consulta cara se ejecutaba» habría sido una observación falsa.
- **Cómo se detectó**: leyendo el detalle del primer test fallido (código recibido) antes de escribir
  la reflexión.
- **Cómo se corrigió**: se repitió la observación con una consulta válida en ese esquema
  (`pedidos { mesa { pedidos { items { producto { nombre } } } } }`, sin `limit`) sobre
  `7fef301~1`, con 60 pedidos en 3 mesas: 6 121 objetos y 133 KB. En el código actual la misma
  consulta responde `TOO_MANY_REQUESTS` sin ejecutar SQL. Eso es lo que quedó en la reflexión.

## 21. Un test E2E de la 021 dejaba la base sucia y rompía otro test

- **Qué se pidió**: la 021 (panel admin sobre GraphQL), con sus E2E.
- **Qué devolvió**: `e2e/admin.spec.ts` CA-12 cambia el rol del `mozo` a `BARISTA` y lo verifica.
  Corrido solo, pasaba.
- **Qué estaba mal**: `resetear` y `sembrar` no restauran los roles de los usuarios. En la suite
  completa, `admin.spec.ts` corre antes que `barra.spec.ts`, y 020 CA-4 («el mozo no ve botones»)
  fallaba porque el mozo ya era barista.
- **Cómo se detectó**: `npm run test:e2e` completo antes del commit en verde: 28/29.
- **Cómo se corrigió**: commit propio `test: 021 restaurar el rol del mozo después de cada test`, con
  un `afterEach` que lo vuelve a `MOZO` por la API aunque el test falle. No se tocó ninguna aserción;
  se comprobó que, sin el código de la 021, el test seguía en rojo. Quedó 29/29.

## 22. Un commit de spec que no incluía el cambio del plan

- **Qué se pidió**: corregir la spec 022 (spec, plan y tareas) en un solo commit.
- **Qué devolvió**: el agente editó `plan.md` con un script de Python y commiteó.
- **Qué estaba mal**: Python no está instalado en la máquina; el script falló, pero el commit se hizo
  igual, sin el cambio del plan.
- **Cómo se detectó**: el mensaje de error en la salida del comando, revisado después del commit.
- **Cómo se corrigió**: se aplicó el cambio con el editor y se enmendó ese commit local (todavía no
  se había compartido). Lección: encadenar el commit solo si el paso anterior terminó bien.

## 23. Un test laxo escondía que el menú de mesa pedía los productos dos veces

- **Qué se pidió**: la 022 CA-10 (023 SC-003): cada acción del menú de mesa hace **exactamente un**
  `POST /graphql`.
- **Qué devolvió**: `menu-mesa/e2e/peticiones.spec.ts` filtraba por `Productos` o `CatalogoSitio` y
  pedía «más de cero».
- **Qué estaba mal**: la operación se llama `MenuProductos`, así que el test no encontraba nada y
  fallaba; y aun con el nombre correcto, «más de cero» no verificaba el criterio. Al exigir
  exactamente una, apareció que la carga hacía **dos** `MenuProductos`: la E2E corría contra
  `npm run dev` y `StrictMode` de React ejecuta cada efecto dos veces en desarrollo.
- **Cómo se detectó**: `npm run test:e2e:menu-mesa` el 16/12 (antes no arrancaba en Windows, entrada
  17), y después el test corregido en rojo.
- **Cómo se corrigió**: el grupo eligió medir lo que ve el cliente real. `spec: 022 corregir CA-10` y
  `spec: 022 CA-10 sobre el build de producción`; el test exige `['MenuProductos']` y
  `['CrearPedido']` (rojo con `npm run dev`); la config de Playwright de `menu-mesa/` pasó a
  `npm run build` + `vite preview` (verde, 4/4). La alternativa descartada era aceptar dos pedidos en
  desarrollo y aflojar el criterio.

## 24. Spec, rojo y verde en la misma rama, sin PR de spec aprobado antes

- **Qué se pidió**: el 16/12, terminar la 021 (front admin) con el ciclo SDD → TDD.
- **Qué devolvió**: el agente hizo los commits en orden (`spec`, `test (rojo)`, `feat (verde)`) pero
  todos en `feature/021-front-admin`, sin subir la spec a un PR propio antes de implementar.
- **Qué estaba mal**: el enunciado pide que el grupo **apruebe la spec en un PR antes de
  implementar**. El orden de los commits era correcto, pero la aprobación no existió: el agente
  confundió «spec antes que el código en el historial» con «spec aprobada antes que el código».
- **Cómo se detectó**: el 17/12, al revisar el estado del trabajo contra el PDF del TP: la 021 era la
  única spec sin PR de spec (las demás pasaron por #18, #42, #45, #46).
- **Cómo se corrigió**: sin reescribir el historial, se creó `spec/021-front-admin` en el commit de
  la spec y se abrió su PR (#55), revisado y mergeado antes del PR de la implementación. Lección:
  el agente no puede dar por aprobada una spec; la aprobación es de otro integrante.

## 25. Un criterio de seguridad quedó como `test.todo` después de que se pudo probar (falla 29)

- **Qué se pidió**: la 015 (batching), cuyo CA-2 dice que un arreglo de 10 `crearPedido` válidos no
  cambia la cantidad de pedidos en la base.
- **Qué devolvió**: como la 004 (`crearPedido`) no existía todavía, el plan (D3) dejó el CA-2 como
  `test.todo` y un sustituto con 10 `logout` que solo revisaba que no hubiera `data`.
- **Qué estaba mal**: la 004 se mergeó el 11/12 (#38) y nadie volvió a activar el test. El sustituto no
  verifica el criterio: un `logout` no deja rastro en la base, así que no prueba que las mutaciones
  no se ejecutaron. `test:seguridad` quedaba «en verde» con 1 `todo`.
- **Cómo se detectó**: el 17/12, al correr `npm run test:seguridad` para la revisión final
  (`96 passed | 1 todo`).
- **Cómo se corrigió**: `test: 015 completar CA-2 con crearPedido` cuenta los pedidos antes y después
  del arreglo, y agrega un control: la misma mutación sola sí crea un pedido, para que el rechazo no
  se deba a una entrada inválida. No hubo rojo porque el batching ya estaba deshabilitado, y así se
  dejó escrito en el commit en lugar de fabricar un rojo. Lección: un `todo` que depende de otra spec
  se anota en el ROADMAP como pendiente de esa spec.

## Pendientes detectados (todavía sin entrada)

Ninguno por ahora.
