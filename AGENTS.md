# AGENTS.md — reglas para agentes de IA (OpenCode, Claude Code)

> Este archivo es el contrato entre el grupo y cualquier agente que trabaje en el repo.
> Los principios completos están en [`.specify/memory/constitution.md`](./.specify/memory/constitution.md);
> si algo de acá la contradice, manda la constitución. El estado del trabajo está en
> [`ROADMAP.md`](./ROADMAP.md).

## Proyecto

Cafetería Origen: migración de la API REST del TP4 a **GraphQL**, conservando las 24 correcciones de
seguridad y corrigiendo las fallas 25–32. Todo en **castellano**: specs, mensajes de error, nombres
de dominio, commits y documentación.

## Stack

- Node.js 20+, TypeScript (`strict`), Express 4.
- Apollo Server 4 (`@apollo/server` con `expressMiddleware`) y graphql 16.
- PostgreSQL (`pg`) en Docker; PGlite en memoria para tests.
- Zod (validación), DataLoader (N+1), GraphQL Code Generator (tipos).
- Tests: Vitest, Supertest, Playwright.

## Mapa del código

| Qué | Dónde |
|---|---|
| Esquema SDL (única fuente de verdad) | `src/graphql/schema.graphql` |
| Resolvers (un archivo por tipo) | `src/graphql/resolvers/` |
| Contexto (usuario de sesión + loaders) | `src/graphql/contexto.ts` |
| DataLoaders | `src/graphql/loaders.ts` |
| Profundidad, costo, alias, `formatError` | `src/graphql/seguridad.ts` |
| Tipos generados (no editar a mano) | `src/graphql/generated/` |
| Dominio y reglas de negocio | `src/services/`, `src/catalogo.ts` (`calcularPrecio()`) |
| Acceso a datos (parametrizado) | `src/db.ts` (`query(text, params)`) |
| Sesión con cookie | `src/middleware/sesion.ts` |
| Front | `src/public/` (único `fetch` en `js/graphql.js`) |
| Specs | `specs/NNN-nombre/` (`spec.md`, `plan.md`, `tasks.md`) |

## Flujo obligatorio: SDD → TDD

1. **Spec primero.** No se escribe código sin una spec aprobada en `specs/NNN-nombre/`. Usar los
   comandos de Spec-Kit: `/speckit.specify` → `/speckit.clarify` (si hace falta) → `/speckit.plan` →
   `/speckit.tasks`. En Claude Code se invocan como `/speckit-specify`, `/speckit-plan`, etc.
2. La spec incluye criterios `CA-n` (*Dado / Cuando / Entonces*), el fragmento de SDL, los errores con
   `extensions.code`, el diseño y tareas chicas con su test.
   **Cada spec tiene solo tres archivos**: `spec.md` (qué y por qué: historias, `CA-n`, SDL, errores,
   riesgos), `plan.md` (cómo: estructura, decisiones, modelo, riesgos y verificación) y `tasks.md`
   (tareas con el `CA-n` y el test que cubre cada una). `/speckit.plan` genera además
   `research.md`, `data-model.md`, `quickstart.md`, `contracts/` y `checklists/`: su contenido útil
   se pasa a `plan.md` y esos archivos se borran. El SDL vive una sola vez en `spec.md`. Modelo a
   seguir: `specs/001-esquema-base/`.
3. **Test en rojo.** Escribir los tests de los criterios; el nombre del test empieza con su criterio
   (`CA-3: rechaza cantidad 0 con BAD_USER_INPUT`). Correrlos y comprobar que **fallan**.
4. **Código en verde.** Implementar lo mínimo para que pasen.
5. **Refactor** si hace falta, con todo en verde.

Commits, uno por paso y en este orden:

```text
spec: NNN nombre
test: NNN nombre (rojo)
feat: NNN nombre (verde)
refactor: NNN nombre
```

## Reglas que el agente NO puede romper

1. **Nunca modificar un test para que pase.** Si un test parece incorrecto, detenerse y avisar: primero
   se corrige la spec en un commit propio (`spec: NNN corregir CA-n`) y recién después el test.
2. **Nunca mezclar** el test en rojo y el código que lo pone verde en el mismo commit.
3. **Sin `any`**, tampoco en resolvers ni tests. Usar los tipos generados por `npm run codegen`.
4. **SQL siempre parametrizado** con `$1, $2…` vía `query(text, params)`. Nunca concatenar ni
   interpolar valores en SQL.
5. **Resolvers delgados:** validan con Zod, controlan el rol y llaman a `services/`. La lógica de
   negocio no se mueve a los resolvers. El precio sale solo de `calcularPrecio()`.
6. **Autorización en cada resolver y en cada campo sensible**, no solo en la query raíz ni en el front.
7. **Errores con `extensions.code`** (`BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN`,
   `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`). El `message` va en castellano, apto para el usuario,
   sin stack, sin SQL y sin reflejar la entrada sin escapar.
8. **Relaciones con DataLoader.** Nada de una consulta SQL por ítem.
9. **En el front, valores del usuario siempre en `variables`**, operaciones con nombre definidas como
   constantes, y mensajes mostrados con `textContent` (nunca `innerHTML`).
10. **No agregar dependencias** sin que lo pida la spec; las versiones se fijan exactas.
11. **No reabrir fallas del TP4** ni tocar `docker-compose.yml`, `Dockerfile` o la configuración de la
    base sin que lo pida una spec.

## Límites de seguridad (fallas 25–32)

| Falla | Límite |
|---|---|
| 25 Introspección | `introspection: false` y sin Sandbox/Playground con `NODE_ENV=production` |
| 26 Alias | Límite de alias por operación; rate limit de login contado por intento |
| 27 Profundidad | Máximo 6 |
| 28 Costo | Límite de costo por operación y `limit` máximo en listas |
| 29 Batching | Deshabilitado o máximo 5 operaciones por petición |
| 30 Autorización por campo | Control de rol en el resolver de cada campo sensible |
| 31 Sugerencias | Desactivadas en producción |
| 32 Tamaño | Body máximo de 100 KB |

## Antes de dar una tarea por terminada

```bash
npm run typecheck
npm run codegen          # no debe dejar cambios sin commitear
npm test                 # sin Docker
npm run test:seguridad
npm run check:security
npm run test:e2e         # si la spec toca el front
```

Si algo queda en rojo, se informa tal cual; no se oculta ni se desactiva un test.

## Commits y PRs

- Rama `feature/NNN-nombre` desde `dev`; PR a `dev` revisado por otro integrante.
- Los commits generados por el agente llevan su trailer:
  - OpenCode: `Co-Authored-By: OpenCode Agent <noreply@opencode.ai>`
  - Claude Code: `Co-Authored-By: Claude <noreply@anthropic.com>` (o el que indique la herramienta)
- No hacer push ni abrir PRs sin que el integrante lo pida.

## Evidencias para la entrega

- Exportar las sesiones relevantes a `docs/sesiones/` (`/export` en Claude Code; export o `/share` en
  OpenCode).
- Registrar en `USO-DE-IA.md` cada error o propuesta insegura del agente: qué se pidió, qué devolvió,
  qué estaba mal, cómo se detectó (test o revisión) y cómo se corrigió.
