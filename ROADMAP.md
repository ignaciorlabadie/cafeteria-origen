# Roadmap — TP final GraphQL (Cafetería Origen)

> **Este es el único lugar para saber en qué fase está el trabajo y qué sigue.**
> Si una tarea no está en `specs/NNN-nombre/spec.md`, no se implementa.
>
> Última actualización: 2026-12-05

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
| 1 · Esquema GraphQL base | Endpoint `/graphql`, SDL, contexto, errores, codegen | 📝 Spec escrita, pendiente de aprobación |
| 2 · Funcionalidades | Catálogo, precios, pedidos, cola, reseñas, sesión, admin, DataLoader | 📝 Specs escritas, pendientes de aprobación |
| 3 · Seguridad GraphQL | Fallas 25–32 | 📝 Specs escritas, pendientes de aprobación |
| 4 · Front | Cliente, barra y administración consumiendo GraphQL | 📝 Specs escritas, pendientes de aprobación |
| 5 · Cierre | Documentación, bitácora, sesiones, video y CI E2E | 📝 Spec 022 escrita, pendiente de aprobación |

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

Las 22 specs están escritas como borrador en `specs/`. Antes de implementar hay que revisarlas y
aprobarlas en un PR. La 022-documentacion cubre los entregables de la Fase 5.

```text
feature/001-esquema-base
```

1. Revisar `specs/001-esquema-base/spec.md` y aprobarla (o corregirla en un commit `spec:`).
2. Escribir `tests/graphql/esquema.test.ts` y verlo fallar.
3. Implementar `src/graphql/` y montar `/graphql`.
4. Abrir PR a `dev`.

## Backlog de specs

### Fase 1 — Esquema base

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 001-esquema-base | `feature/001-esquema-base` | 📝 Borrador | — |

### Fase 2 — Funcionalidades

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 002-catalogo | `feature/002-catalogo` | 📝 Borrador | — |
| 003-precio-dominio | `feature/003-precio-dominio` | 📝 Borrador | — |
| 004-crear-pedido | `feature/004-crear-pedido` | 📝 Borrador | — |
| 005-seguir-pedido | `feature/005-seguir-pedido` | 📝 Borrador | — |
| 006-cola-transiciones | `feature/006-cola-transiciones` | 📝 Borrador | — |
| 008-sesion | `feature/008-sesion` | 📝 Borrador | — |
| 007-resenas | `feature/007-resenas` | 📝 Borrador | — |
| 009-administracion | `feature/009-administracion` | 📝 Borrador | — |
| 010-dataloader | `feature/010-dataloader` | 📝 Borrador | — |

> **Orden corregido**: 008-sesion va antes de 007-resenas porque `crearResena` exige sesión.
> 007 declara “Depende de: 001, 008”; el orden anterior era una dependencia hacia adelante.
>
> **Seed de E2E**: `Mutation.sembrar` se implementa en 004 (usuarios, catálogo, mesas y pedidos) y
> lo consumen los recorridos de 019–021. `playwright.config.ts` se crea en 019. La cookie de sesión
> (008), el N+1 (010), CSRF (001), batching (015) y tamaño (018) se prueban con Supertest, que es
> el nivel de integración HTTP que pide el PDF.

### Fase 3 — Seguridad GraphQL (fallas 25–32)

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 011-introspeccion | `feature/011-introspeccion` | 📝 Borrador | — |
| 012-alias-rate | `feature/012-alias-rate` | 📝 Borrador | — |
| 013-profundidad | `feature/013-profundidad` | 📝 Borrador | — |
| 014-costo-paginacion | `feature/014-costo-paginacion` | 📝 Borrador | — |
| 015-batching | `feature/015-batching` | 📝 Borrador | — |
| 016-autorizacion-campo | `feature/016-autorizacion-campo` | 📝 Borrador | — |
| 017-sugerencias | `feature/017-sugerencias` | 📝 Borrador | — |
| 018-tamano | `feature/018-tamano` | 📝 Borrador | — |

### Fase 4 — Front

| Spec | Rama | Estado | Dueño |
|---|---|---|---|
| 019-front-cliente | `feature/019-front-cliente` | 📝 Borrador | — |
| 020-barra | `feature/020-barra` | 📝 Borrador | — |
| 021-front-admin | `feature/021-front-admin` | 📝 Borrador | — |

### Fase 5 — Cierre

| Entregable | Archivo | Spec | Estado |
|---|---|---|---|
| Reflexiones de seguridad | `SEGURIDAD-GRAPHQL.md` | 022 | 📝 Borrador |
| Comparativa REST vs GraphQL | `REST-VS-GRAPHQL.md` | 022 | 📝 Borrador |
| Uso de IA | `USO-DE-IA.md` | 022 | 📝 Borrador |
| Bitácora de sesiones | `docs/sesiones/` | 022 | 📝 Borrador |
| README con esquema final y ejemplos | `README.md` | 022 | 📝 Borrador |
| Video de 3–5 min | enlace en `README.md` | 022 | ⬜ |
| E2E en CI | `.github/workflows/ci.yml` | 022 | ⬜ |

La spec que gobierna estos entregables es
[`specs/022-documentacion/spec.md`](./specs/022-documentacion/spec.md). Los tres documentos y
`docs/sesiones/` arrancan como **plantillas** con la estructura y los placeholders; se completan con
evidencia real a medida que las specs 001–021 pasan a verde.

## Pendientes conocidos de Fase 0

- `docker/initdb/01-esquema.sql` **no** tiene todavía `mesas` ni `pedidos.mesa_id`: ese cambio se hace en `feat: 004 crear pedido (verde)`, que es la primera spec que lo necesita. Si se resetea el volumen antes de esa spec, las mesas no existen; hoy ningún código las usa.
- El parser de 100 KB, la introspección, la profundidad, el costo, el batching y el rate limit por intento se implementan en `011`–`018`, cada uno con su test rojo. No se adelantan en `001`.
- Playwright está instalado. `playwright.config.ts` y `tests/e2e/helpers.ts` entran en `019`, la primera spec con recorrido E2E; `Mutation.sembrar` se completa en `004`. Los E2E son los recorridos de `019`–`021`; CSRF, cookie, N+1, batching y tamaño van como integración HTTP (Supertest) en `001`, `008`, `010`, `015` y `018`.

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
