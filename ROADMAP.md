# Roadmap — TP Final: Cafetería Origen de REST a GraphQL

> Único lugar para saber en qué fase está el trabajo y qué sigue.
> Si una tarea no está en `specs/NNN-nombre/spec.md`, no se implementa.
>
> Entrega: **21/12/2026** · Herramienta SDD: **Spec-Kit** · Última actualización: 07/12/2026

## Cómo trabaja el equipo

1. Buscar en este roadmap la primera spec `🚧` o `📝 Spec en revisión` asignada.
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

## Estado de fases

| Fase | Fechas | Alcance | Estado |
|---|---|---|---|
| 0 · Infraestructura | 07–09/12 | Spec-Kit, AGENTS.md, deps, Vitest + PGlite, contador de queries, CI sin Docker | ✅ Mergeada (PR #17) |
| 1 · Esquema base | 09–10/12 | SDL, codegen, contexto, errores, `formatError`, `/graphql` montado | ✅ Mergeada (#18 spec, #19 implementación) |
| 2 · Funcionalidades | 10–15/12 | Specs 002–010 | 📝 Specs escritas, en revisión (rama `spec/fase-2`) |
| 3 · Seguridad GraphQL | 14–17/12 | Fallas 25–32 (specs 011–018) + batería TP4 migrada | 📝 Spec en revisión |
| 4 · Front | 15–18/12 | `graphql.js`, `barra.html`, admin, E2E Playwright | 📝 Spec en revisión |
| 5 · Cierre | 18–21/12 | Documentación, bitácora, sesiones, video, `dev` → `main` | 📝 Spec en revisión |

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
| Exportar sesión del agente a `docs/sesiones/` | 📝 Spec en revisión |

## Fase 1 — Esquema base (bloqueante)

| Spec | Contenido | Estado | Dueño |
|---|---|---|---|
| 001-esquema-base | `schema.graphql`, codegen, `contexto.ts`, helpers de error y de rol, `formatError`, `expressMiddleware` en `POST /graphql`, `csrfPrevention`, `resetear`/`sembrar` solo en test, harness `executeOperation` | ✅ Mergeada (#18, #19) | Ignacio |

## Fase 2 — Funcionalidades

| Spec | Contenido | Estado | Dueño |
|---|---|---|---|
| 002-catalogo | `productos(filtro)` parametrizado, `producto(id)` → null | 📝 Spec en revisión | A |
| 003-precio-dominio | `precio` desde `calcularPrecio()` (expreso mediano Colombia = 7360) | 📝 Spec en revisión | A |
| 004-crear-pedido | Tabla `mesas` + `pedidos.mesa_id`, 1–20 ítems × cantidad 1–20, total en API, `PENDIENTE` | 📝 Spec en revisión | B |
| 005-seguir-pedido | `pedido(id)` público | 📝 Spec en revisión | B |
| 006-cola-transiciones | `pedidos(...)`, `cambiarEstadoPedido`, máquina de estados, migración de estados | 📝 Spec en revisión | C |
| 007-resenas | `resenas`, `crearResena` (sesión, 1–500, puntaje 1–5) | 📝 Spec en revisión | C |
| 008-sesion | `login`, `logout`, `yo`, mismo mensaje de error, rate limit por intento | 📝 Spec en revisión | D |
| 009-administracion | `usuarios`, `cambiarRol` (no a sí mismo), `reportePorOrigen`, `probarConexion` | 📝 Spec en revisión | D |
| 010-dataloader | `loaders.ts` + test que cuenta SQL (20 pedidos con productos y mesas) | 📝 Spec en revisión | A/B |

**Orden de implementación** (por dependencias): 002 → 003 → 004 → 005 y 006 → 010. La 007, la 008 y la 009 dependen solo de la 001 y pueden ir en paralelo desde el principio. Cada dueño revisa y aprueba su spec en el PR de `spec/fase-2` e implementa la suya (rojo → verde) con su agente.

Al cerrar la fase: migrar `tests/{productos,pedidos,auth,reportes}.test.ts` a `/graphql` y eliminar `src/routes/*.routes.ts` (salvo subida de imágenes y `/api/salud`). Todo test eliminado se justifica en el PR.

## Fase 3 — Seguridad GraphQL

| Spec | Falla | Corrección | Estado | Dueño |
|---|---|---|---|---|
| 011-introspeccion | 25 | `introspection: false` y sin landing page en producción | 🚧 Implementada, PR en revisión | Ignacio |
| 012-alias-rate | 26 | Límite de alias + rate limit por intento de login | ⬜ Después de la 008 | — |
| 013-profundidad | 27 | Profundidad máxima 6 | 🚧 Implementada, PR en revisión | Ignacio |
| 014-costo | 28 | Límite de costo + `limit` máximo | ⬜ Después de la 002 y la 006 | — |
| 015-batching | 29 | Batching deshabilitado (o máx. 5) | 🚧 Implementada, PR en revisión | Ignacio |
| 016-auth-campo | 30 | Rol controlado en `Mesa.pedidos` y campos sensibles | ⬜ Después de la 006 | — |
| 017-sugerencias | 31 | Sin "Did you mean" en producción | 🚧 Implementada, PR en revisión | Ignacio |
| 018-tamano | 32 | Body máximo 100 KB | 🚧 Implementada, PR en revisión | Ignacio |

Además: migrar `tests/seguridad*.test.ts` a GraphQL y ampliar `scripts/check-security.ts`.

## Fase 4 — Front

| Spec | Contenido | Estado | Dueño |
|---|---|---|---|
| 019-front-cliente | `public/js/graphql.js` (`consultar`), migrar `app.js` | ⬜ | — |
| 020-barra | `barra.html`: cola en una consulta, avanzar estado, polling 10 s | ⬜ | — |
| 021-front-admin | Migrar `admin.js` (imágenes siguen por REST) | ⬜ | — |
| 022-e2e | Playwright: cliente envía pedido; barista lo pasa a LISTO | ⬜ | — |
| (opcional) | Menú de mesa React del TP3 con MSW GraphQL (+10) | ⬜ | — |

## Fase 5 — Cierre

| Entregable | Archivo | Estado |
|---|---|---|
| README (levantar, tests por nivel, esquema, ejemplos, SDD, video) | `README.md` | ⬜ |
| Reflexión por falla 25–32 | `SEGURIDAD-GRAPHQL.md` | ⬜ |
| Ganancias y pérdidas de la migración | `REST-VS-GRAPHQL.md` | ⬜ |
| Bitácora (≥5 entradas, ≥2 sobre 25–32) — se completa durante todo el TP | `USO-DE-IA.md` | ⬜ |
| ≥3 sesiones exportadas (spec, TDD, seguridad) | `docs/sesiones/` | 🚧 2 de 3 (01 spec, 02 TDD y seguridad) |
| Video 3–5 min | link en `README.md` | ⬜ |
| PR final `dev` → `main` | — | ⬜ |

## Brechas de dominio detectadas (se resuelven en su spec)

- No existe la tabla `mesas` y `pedidos.mesa` es `TEXT` → **004**.
- Los estados actuales (`'abierto'`, …) no coinciden con `EstadoPedido` → **006**.
- `productos.tipo` (`espresso|filtrado|pasteleria`) → enum `EXPRESO|FILTRADO|PASTELERIA`; `variedad` = origen → **002**.
- `comentarios.calificacion` → `Resena.puntaje`; el autor sale de la sesión → **007**.
- Roles en minúscula → enum `Rol` → **008/009**.
- `reportePorOrigen(desde, hasta)` no existe en `reportes.service.ts` → **009**.
- `/api/_diagnostico` (`debug.routes.ts`) no tiene equivalente GraphQL (fallas 21–22) → se elimina en el cierre de la Fase 2.
