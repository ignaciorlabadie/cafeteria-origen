# Roadmap — TP final GraphQL (Cafetería Origen)

> **Este es el único lugar para saber en qué fase está el trabajo y qué sigue.**
> Si una tarea no está en `specs/NNN-nombre/spec.md`, no se implementa.
>
> Última actualización: 2026-12-04

## Cómo trabaja el equipo

1. Abrir este roadmap y buscar la primera spec `🚧` o `⬜`.
2. Leer `specs/NNN-nombre/spec.md` completo (criterios `CA-n`, SDL, errores, diseño).
3. Crear la rama `feature/NNN-nombre` desde `dev`.
4. Seguir el ciclo, sin excepciones:
   ```text
   spec: NNN nombre
   test: NNN nombre (rojo)
   feat: NNN nombre (verde)
   refactor: NNN nombre   (solo si hace falta)
   ```
5. Correr antes de abrir el PR:
   ```bash
   npm test
   npm run test:seguridad
   npm run typecheck
   npm run check:security
   ```
6. Abrir PR a `dev`; otro integrante revisa. Los commits del agente llevan `Co-Authored-By`.

Reglas completas: [`AGENTS.md`](./AGENTS.md) y [`.specify/memory/constitution.md`](./.specify/memory/constitution.md).

## Estado de fases

| Fase | Alcance | Estado |
|---|---|---|
| 0 · Infraestructura | Spec-Kit, Vitest + PGlite, esquema de test, Docker, CI | ✅ Hecha en `chore/fase-0-infra` |
| 1 · Esquema GraphQL base | Endpoint `/graphql`, SDL, contexto, errores, codegen | 🚧 **Próxima: 001-esquema-base** |
| 2 · Funcionalidades | Catálogo, precios, pedidos, cola, reseñas, sesión, admin, DataLoader | ⬜ Pendiente |
| 3 · Seguridad GraphQL | Fallas 25–32 | ⬜ Pendiente |
| 4 · Front | Cliente, barra y administración consumiendo GraphQL | ⬜ Pendiente |
| 5 · Cierre | Documentación, bitácora, sesiones, video y CI E2E | ⬜ Pendiente |

### Estado verificado de Fase 0

| Control | Resultado |
|---|---|
| `npm test` (sin Docker, PGlite) | ✅ 28/28 |
| `npm run test:seguridad` (sin Docker) | ✅ 29/29 |
| `npm run test:todo` | ✅ 57/57 |
| `npm run typecheck` | ✅ limpio |
| `npm run check:security` | ✅ 37/37 |
| Tests dentro del contenedor | ✅ 28/28 |

> El commit `test(infra): migrar la suite a Vitest (rojo)` de Fase 0 es **rojo a propósito**:
> es la evidencia TDD de la migración. El commit siguiente, `feat(infra): driver PGlite`,
> deja todo en verde. No “arreglar” ese commit.

## Próximo paso

```text
feature/001-esquema-base
```

1. Escribir `specs/001-esquema-base/spec.md` con sus `CA-n`.
2. Escribir `tests/graphql/esquema.test.ts` y verlo fallar.
3. Implementar `src/graphql/` y montar `/graphql`.
4. Abrir PR a `dev`.

## Backlog de specs

### Fase 1 — Esquema base

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 001-esquema-base | `feature/001-esquema-base` | 🚧 Próxima | — |

### Fase 2 — Funcionalidades

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 002-catalogo | `feature/002-catalogo` | ⬜ | — |
| 003-precio-dominio | `feature/003-precio-dominio` | ⬜ | — |
| 004-crear-pedido | `feature/004-crear-pedido` | ⬜ | — |
| 005-seguir-pedido | `feature/005-seguir-pedido` | ⬜ | — |
| 006-cola-transiciones | `feature/006-cola-transiciones` | ⬜ | — |
| 007-resenas | `feature/007-resenas` | ⬜ | — |
| 008-sesion | `feature/008-sesion` | ⬜ | — |
| 009-administracion | `feature/009-administracion` | ⬜ | — |
| 010-dataloader | `feature/010-dataloader` | ⬜ | — |

### Fase 3 — Seguridad GraphQL (fallas 25–32)

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 011-introspeccion | `feature/011-introspeccion` | ⬜ | — |
| 012-alias-rate | `feature/012-alias-rate` | ⬜ | — |
| 013-profundidad | `feature/013-profundidad` | ⬜ | — |
| 014-costo | `feature/014-costo` | ⬜ | — |
| 015-batching | `feature/015-batching` | ⬜ | — |
| 016-auth-campo | `feature/016-auth-campo` | ⬜ | — |
| 017-sugerencias | `feature/017-sugerencias` | ⬜ | — |
| 018-tamano | `feature/018-tamano` | ⬜ | — |

### Fase 4 — Front

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 019-front-cliente | `feature/019-front-cliente` | ⬜ | — |
| 020-barra | `feature/020-barra` | ⬜ | — |
| 021-front-admin | `feature/021-front-admin` | ⬜ | — |

### Fase 5 — Cierre

| Entregable | Archivo | Estado |
|---|---|---|
| Reflexiones de seguridad | `SEGURIDAD-GRAPHQL.md` | ⬜ |
| Comparativa REST vs GraphQL | `REST-VS-GRAPHQL.md` | ⬜ |
| Uso de IA | `USO-DE-IA.md` | ⬜ |
| Bitácora de sesiones | `docs/sesiones/` | ⬜ |
| Video de 3–5 min | enlace en `README.md` | ⬜ |
| E2E en CI | `.github/workflows/ci.yml` | ⬜ |

## Pendientes conocidos de Fase 0

- `docker/initdb/01-esquema.sql` **no** tiene todavía `mesas` ni `pedidos.mesa_id`: ese cambio se hace en `feat: 004 crear pedido (verde)`, que es la primera spec que lo necesita. Si se resetea el volumen antes de esa spec, las mesas no existen; hoy ningún código las usa.
- El parser de 100 KB, la introspección, la profundidad, el costo, el batching y el rate limit por intento se implementan en `011`–`018`, cada uno con su test rojo. No se adelantan en `001`.
- Playwright está instalado, pero `playwright.config.ts` y los E2E entran en `019`.

## Dónde está cada cosa

| Necesito… | Archivo |
|---|---|
| Saber cómo trabajar | `AGENTS.md` |
| Conocer los principios | `.specify/memory/constitution.md` |
| Escribir una spec | `.specify/templates/spec-template.md` |
| Ver la spec de una funcionalidad | `specs/NNN-nombre/spec.md` |
| Ejecutar el flujo SDD | `.opencode/commands/speckit.*.md` (`/speckit.specify`, `/speckit.plan`, `/speckit.tasks`) |
| Levantar y probar la app | `README.md` |
| Ver qué valida el CI | `.github/workflows/ci.yml` |
| Revisar el checklist de seguridad | `scripts/check-security.ts` |
