# Roadmap — TP Final: Cafetería Origen de REST a GraphQL

> Único lugar para saber en qué fase está el trabajo y qué sigue.
> Si una tarea no está en `specs/NNN-nombre/spec.md`, no se implementa.
>
> Entrega: **21/12/2026** · Herramienta SDD: **Spec-Kit** · Última actualización: 18/12/2026

## Cómo trabaja el equipo

1. Buscar en este roadmap la primera spec `⬜` o `📝` asignada a tu nombre (ver **Reparto**).
2. Crear la rama `feature/NNN-nombre` desde `dev`.
3. Seguir el ciclo, sin excepciones y en commits separados:
   ```text
   spec: NNN nombre              (spec.md, plan.md, tasks.md — se aprueba en PR antes de implementar)
   test: NNN nombre (rojo)       (tests que nombran sus criterios: "CA-3: rechaza cantidad 0 con BAD_USER_INPUT")
   feat: NNN nombre (verde)
   refactor: NNN nombre          (solo si hace falta)
   ```
4. Antes de abrir el PR:
   ```bash
   npm run typecheck && npm test && npm run test:seguridad && npm run check:security
   ```
5. PR a `dev`, revisado por **otro integrante**. Los commits del agente llevan `Co-Authored-By`.
6. El agente **no modifica un test para que pase**: si un test está mal, primero se corrige la spec en un commit propio.

Reglas completas: `AGENTS.md`.

## Reparto (acordado el 08/12)

Ignacio hizo la Fase 0, la Fase 1, las specs 002–010 y las fallas 25, 27, 29, 31 y 32, así que lo que
queda se reparte entre los otros tres para equilibrar commits:

| Integrante | Funcionalidades | Seguridad | Front | Cierre |
|---|---|---|---|---|
| Ramiro | 007, 008, 009 | 012 (falla 26) | 021 admin | `USO-DE-IA.md` (consolidar) y 3.ª sesión exportada |
| Juan | 004, 005, 006, 010 | 016 (falla 30) | 020 `barra.html` | `REST-VS-GRAPHQL.md` (medición con DevTools) |
| Emmanuel | 002, 003 | 014 (falla 28), batería TP4 migrada, `check:security`, borrar rutas REST | 022 E2E | `README.md` |
| Los tres | | Reflexión de su falla en `SEGURIDAD-GRAPHQL.md` | | Video |

El 12/12 Ignacio tomó la 019 (cliente `graphql.js`) para destrabar la 020, la 021 y la 022.
El 16/12 Ignacio tomó la 021 y la corrección de la 022.

## Estado de fases

| Fase | Fechas | Alcance | Estado |
|---|---|---|---|
| 0 · Infraestructura | 07–09/12 | Spec-Kit, AGENTS.md, deps, Vitest + PGlite, contador de queries, CI sin Docker | ✅ Mergeada (PR #17) |
| 1 · Esquema base | 09–10/12 | SDL, codegen, contexto, errores, `formatError`, `/graphql` montado | ✅ Mergeada (#18 spec, #19 implementación) |
| 2 · Funcionalidades | 10–15/12 | Specs 002–010 | ✅ 002 a 010 mergeadas |
| 3 · Seguridad GraphQL | 14–17/12 | Fallas 25–32 (specs 011–018) + batería TP4 migrada | ✅ 8 de 8 mergeadas (#22–#27, #31, #45, #48, #51); batería TP4 migrada |
| 4 · Front | 15–18/12 | `graphql.js`, `barra.html`, admin, E2E Playwright | ✅ 019 a 023 mergeadas (corrección de la 022 en #54; 021 en #55 spec y #56 implementación) |
| 5 · Cierre | 18–21/12 | Documentación, bitácora, sesiones, video, `dev` → `main` | 🚧 Video, bitácora, README, reflexiones 25–32, `REST-VS-GRAPHQL.md` y 3.ª sesión mergeados (#58); falta el PR final `dev` → `main` |

## Fase 0 — Infraestructura

| Paso | Estado |
|---|---|
| Verificar TP4 en verde (Docker): `npm test` 28/28, `test:seguridad` 29/29, `check:security` 37/37 | ✅ 07/12 |
| Medir con DevTools las peticiones de la pantalla de pedidos **con REST** (para `REST-VS-GRAPHQL.md`) | ✅ 07/12 |
| `chore(sdd)`: inicializar Spec-Kit (`.specify/`, constitución) | ✅ 07/12 |
| `docs`: `AGENTS.md` | ✅ 07/12 |
| `chore(deps)`: Apollo Server 4, graphql 16, dataloader, zod, graphql-depth-limit, codegen, vitest, PGlite, Playwright (versiones fijas) | ✅ 07/12 |
| `test(infra)` (rojo) → `feat(infra)` (verde): Vitest + driver PGlite con contador de consultas | ✅ 07/12 |
| CI sin Docker: typecheck, `npm test`, `test:seguridad`, `check:security` | ✅ 07/12 |
| Exportar sesión del agente a `docs/sesiones/` | ✅ 07/12 |

## Fase 1 — Esquema base (bloqueante)

| Spec | Contenido | Estado | Dueño |
|---|---|---|---|
| 001-esquema-base | `schema.graphql`, codegen, `contexto.ts`, helpers de error y de rol, `formatError`, `expressMiddleware` en `POST /graphql`, `csrfPrevention`, `resetear`/`sembrar` solo en test, harness `executeOperation` | ✅ Mergeada (#18, #19) | Ignacio |

## Fase 2 — Funcionalidades

| Spec | Contenido | Estado | Dueño |
|---|---|---|---|
| 002-catalogo | `productos(filtro)` parametrizado, `producto(id)` → null | ✅ Mergeada (#34) | Emmanuel |
| 003-precio-dominio | `precio` desde `calcularPrecio()` (expreso mediano Colombia = 7360) | ✅ Mergeada (PR #37) | Emmanuel |
| 004-crear-pedido | Tabla `mesas` + `pedidos.mesa_id`, 1–20 ítems × cantidad 1–20, total en API, `PENDIENTE` | ✅ Mergeada (PR #38) | Juan |
| 005-seguir-pedido | `pedido(id)` público | ✅ Mergeada (PR #39) | Juan |
| 006-cola-transiciones | `pedidos(...)`, `cambiarEstadoPedido`, máquina de estados, migración de estados | ✅ Mergeada (PR #40) | Juan |
| 007-resenas | `resenas`, `crearResena` (sesión, 1–500, puntaje 1–5) | ✅ Mergeada (#30) | Ramiro |
| 008-sesion | `login`, `logout`, `yo`, mismo mensaje de error, rate limit por intento | ✅ Mergeada | Ramiro |
| 009-administracion | `usuarios`, `cambiarRol` (no a sí mismo), `reportePorOrigen`, `probarConexion` | ✅ Mergeada | Ramiro |
| 010-dataloader | `loaders.ts` + test que cuenta SQL (20 pedidos con productos y mesas) | ✅ Mergeada (PR #47) | Juan |

**Orden de implementación** (por dependencias): 002 → 003 → 004 → 005 y 006 → 010. La 007, la 008 y la 009 dependen solo de la 001 y pueden ir en paralelo desde el principio. Cada dueño implementa la suya (rojo → verde) con su agente.

Al cerrar la fase: migrar `tests/{productos,pedidos,auth,reportes}.test.ts` a `/graphql` y eliminar `src/routes/*.routes.ts` (salvo subida de imágenes y `/api/salud`). Todo test eliminado se justifica en el PR. ✅ Hecho: solo queda `src/routes/admin.routes.ts` (subida de imágenes).

## Fase 3 — Seguridad GraphQL

| Spec | Falla | Corrección | Estado | Dueño |
|---|---|---|---|---|
| 011-introspeccion | 25 | `introspection: false` y sin landing page en producción | ✅ Mergeada | Ignacio |
| 012-alias-rate | 26 | [Límite de alias](specs/012-alias-rate/spec.md) + rate limit por intento de login | ✅ Mergeada (#31) | Ramiro |
| 013-profundidad | 27 | Profundidad máxima 6 | ✅ Mergeada | Ignacio |
| 014-costo | 28 | Límite de costo + `limit` máximo | ✅ Mergeada (#45 spec, #48 implementación) | Emmanuel |
| 015-batching | 29 | Batching deshabilitado (o máx. 5) | ✅ Mergeada; CA-2 (era `test.todo`) completado y mergeado (#57) | Ignacio |
| 016-auth-campo | 30 | Rol controlado en `Mesa.pedidos` y campos sensibles | ✅ Mergeada (#51) | Juan |
| 017-sugerencias | 31 | Sin "Did you mean" en producción | ✅ Mergeada | Ignacio |
| 018-tamano | 32 | Body máximo 100 KB | ✅ Mergeada | Ignacio |

Además: migrar `tests/seguridad*.test.ts` a GraphQL y ampliar `scripts/check-security.ts` (Emmanuel). ✅ Hecho.

## Fase 4 — Front

| Spec | Contenido | Estado | Dueño |
|---|---|---|---|
| 019-front-cliente | `public/js/graphql.js` (`consultar`), migrar `app.js`, login de reseñas, carrito sin totales | ✅ Mergeada (#42 spec, #43 implementación) | Ignacio (reasignada el 12/12) |
| 020-barra | `barra.html`: cola en una consulta, avanzar estado, polling 10 s | ✅ Mergeada (PR #52) | Juan |
| 021-front-admin | Migrar `admin.js` (imágenes siguen por REST): `PanelAdmin` en una petición, estados, roles, reporte, `probarConexion`, `subirImagen` | ✅ Mergeada (#55 spec, #56 implementación) | Ignacio |
| 022-e2e | Playwright: cliente envía pedido; barista lo pasa a LISTO. Incluye la T020 de la 023: adaptar `menu-mesa/e2e/` (`playwright.config.ts` y `helpers.ts`) a `resetear`/`sembrar` por `/graphql` y medir SC-003. **También incluye los tests `019 CA-11` a `019 CA-14`** (excepción justificada en la spec 019) | ✅ Mergeada (#46 spec, #49 implementación). 🚧 16/12: 5 tests fallaban y el recorrido de la barista era `fixme`; corregido en `fix/022-e2e` (`test:e2e` 16/16 y `test:e2e:menu-mesa` 4/4 sobre el build de producción), mergeado (#54) | Emmanuel |
| 023-menu-mesa-graphql (opcional) | Menú de mesa React del TP3 en `menu-mesa/`, con MSW GraphQL (+10) | ✅ Mergeada (#36); T020 movida a la 022 | Ignacio |

## Fase 5 — Cierre

| Entregable | Archivo | Estado |
|---|---|---|
| README (levantar, tests por nivel, esquema, ejemplos, SDD, video) | `README.md` | ✅ Mergeado (#50); actualizado con la 021 y el modo de Docker (#58) |
| Reflexión por falla 25–32 | `SEGURIDAD-GRAPHQL.md` | ✅ 8 de 8 (la 28 en #58) |
| Ganancias y pérdidas de la migración | `REST-VS-GRAPHQL.md` | ✅ Mediciones REST (07/12) y GraphQL (16/12) con DevTools y temas (caché HTTP, códigos de estado, subida de archivos), mergeado (#58) |
| Bitácora (≥5 entradas, ≥2 sobre 25–32) — se completa durante todo el TP | `USO-DE-IA.md` | ✅ 25 entradas |
| ≥3 sesiones exportadas (spec, TDD, seguridad) | `docs/sesiones/` | ✅ 3 de 3 (01 spec, 02 TDD y seguridad, 03 cierre: TDD y seguridad) |
| Video 3–5 min | link en `README.md` | ✅ Grabado; link en el README |
| Verificación final sobre `dev` (18/12) | — | ✅ `typecheck` sin errores, `codegen` sin cambios, `npm test` 181/181, `test:seguridad` 97/97, `check:security` 58/58, `test:e2e` 29/29, `test:e2e:menu-mesa` 4/4; `docker compose up -d --build` con `app` y `db` *healthy* y `GET /api/salud` 200. ⚠️ `022 CA-3` (`e2e/entorno.spec.ts`) falló 1 vez en una corrida completa y después pasó 10/10 seguidas y en 2 corridas completas: le da 5 s a `npx tsx`, poco con la máquina cargada. Si se quiere ampliar, primero `spec: 022 corregir CA-3` |
| PR final `dev` → `main` | — | ⬜ |

## Brechas de dominio detectadas (se resuelven en su spec)

✅ Todas resueltas en sus specs. Se dejan como registro.

- No existe la tabla `mesas` y `pedidos.mesa` es `TEXT` → **004**.
- Los estados actuales (`'abierto'`, …) no coinciden con `EstadoPedido` → **006**.
- `productos.tipo` (`espresso|filtrado|pasteleria`) → enum `EXPRESO|FILTRADO|PASTELERIA`; `variedad` = origen → **002**.
- `comentarios.calificacion` → `Resena.puntaje`; el autor sale de la sesión → **007**.
- Roles en minúscula → enum `Rol` → **008/009**.
- `reportePorOrigen(desde, hasta)` no existe en `reportes.service.ts` → **009**.
- `tests/graphql/esquema.test.ts` (CA-14 de la 001) usa `productos` y `cambiarEstadoPedido` como ejemplos de operación pendiente: quien implemente la 002 o la 006 corrige primero el ejemplo en `specs/001-esquema-base/tasks.md` (`spec: 001 corregir CA-14`), como se hizo con `login` en la 008.
- `/api/_diagnostico` (`debug.routes.ts`) no tiene equivalente GraphQL (fallas 21–22) → se elimina en el cierre de la Fase 2.
