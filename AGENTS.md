# AGENTS.md — Cafetería Origen (TP final GraphQL)

Este documento es el contrato de trabajo para los agentes que participen del TP final. Leelo completo
antes de tocar código.

## Contexto

Cafetería Origen es una API Express + PostgreSQL que ya completó el TP4 de seguridad. El TP final
reemplaza la API REST por una API GraphQL y migra el front para consumirla. El dominio, los servicios
y las reglas de negocio se conservan: GraphQL es otra puerta al mismo dominio.

Fecha límite de entrega: **21/12/2026**.

## Stack obligatorio

- Node.js >= 20, TypeScript `strict: true`, **sin `any`**.
- Apollo Server 4 (`@apollo/server`) + `graphql` 16, montado con `expressMiddleware` sobre Express 4.
- GraphQL Code Generator: el SDL (`src/graphql/schema.graphql`) es la única fuente de verdad.
- Zod para validar la entrada de las mutaciones.
- DataLoader para evitar N+1.
- Vitest para unitarios, resolvers e integración; Playwright para E2E.
- PGlite (`DB_DRIVER=pglite`) para que `npm test` corra sin Docker.
- PostgreSQL 16 en Docker para desarrollo y E2E.

## Orden de trabajo: SDD → TDD

Para cada funcionalidad (las 10 de la API y las fallas 25 a 32) se sigue este orden, sin excepciones:

1. `spec: <funcionalidad>` — `specs/NNN-nombre/spec.md` con criterios `CA-n` en formato
   Dado/Cuando/Entonces, fragmento de SDL, errores con `extensions.code`, diseño y tareas.
2. `test: <funcionalidad> (rojo)` — tests que nombran los `CA-n`, ejecutados y fallando.
3. `feat: <funcionalidad> (verde)` — implementación que los pone en verde.
4. `refactor: <funcionalidad>` — solo si hace falta.

Reglas:

- **No se modifica un test para que pase.** Si el test está mal, primero se corrige la spec en un
  commit propio y después el test.
- Cada test debe nombrar el criterio que cubre, por ejemplo:
  `CA-3: rechaza cantidad 0 con BAD_USER_INPUT`.
- No se implementa nada que no esté en la spec.
- Los commits generados por el agente llevan `Co-Authored-By`.

## Arquitectura

```text
src/graphql/
  schema.graphql                 # contrato SDL
  contexto.ts                    # usuario de sesión + loaders
  loaders.ts                     # DataLoader
  seguridad.ts                   # profundidad, costo, alias, batching, formatError
  errores.ts                     # GraphQLError y extensions.code
  resolvers/                     # un archivo por tipo
  generated/resolvers-types.ts   # generado por npm run codegen
src/services/                    # reglas de negocio (no se mueven a los resolvers)
```

- Resolvers delgados: validan entrada con Zod, controlan el rol y llaman a `services/`.
- La autorización se aplica **en cada resolver o campo sensible**, nunca solo en el front ni en la
  raíz de la query.
- Los precios salen de `calcularPrecio()`; nunca se recalculan en el resolver ni en el front.
- Las consultas SQL son **parametrizadas** (`$1`, `$2`, ...). Nunca se concatena entrada del usuario.

## Seguridad (no negociable)

- Mantener las 24 correcciones del TP4.
- Errores esperados con `extensions.code`: `BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`,
  `FORBIDDEN`, `TOO_MANY_REQUESTS`. Nunca terminan como `INTERNAL_SERVER_ERROR`.
- `INTERNAL_SERVER_ERROR` devuelve un mensaje genérico, sin stack, SQL ni detalles internos.
- Los mensajes de error no reflejan la entrada del usuario sin escapar.
- `csrfPrevention` de Apollo activo + cookie `SameSite` del TP4.
- Límite de intentos de login **por intento**, no por petición HTTP.
- Introspección y sugerencias del esquema desactivadas con `NODE_ENV=production`.
- Límites: profundidad máxima 6, costo por operación, máximo de alias, batching deshabilitado (o
  máximo 5 operaciones) y body de 100 KB.
- `probarConexion` valida el host contra una lista blanca y no invoca un shell.

## Comandos

```bash
npm run dev            # servidor en desarrollo
npm test               # Vitest (unitarios, resolvers, integración) sin Docker
npm run test:seguridad # batería de seguridad GraphQL
npm run test:e2e       # Playwright con la app real
npm run check:security # checklist estático del TP4
npm run codegen        # regenerar tipos desde el SDL
npm run typecheck      # tsc --noEmit
```

## Definición de terminado por funcionalidad

- Spec aprobada y commiteada antes del código.
- Tests de todos los `CA-n` en verde y nombrando el criterio.
- `npm test`, `npm run test:seguridad`, `npm run check:security` y `npm run typecheck` en verde.
- Casos de error cubiertos con `extensions.code`.
- Autorización probada con contexto anónimo, cliente, barista y admin cuando corresponda.
- Documentación actualizada si cambia el contrato.
