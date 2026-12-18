# Constitución de Cafetería Origen (TP final GraphQL)

Proyecto del TP final de Programación IV (TUP · UTN FRBB): migrar la API REST de Cafetería Origen
(Express + TypeScript + PostgreSQL) a GraphQL (Apollo Server 4 + graphql 16), migrar el front para
que la consuma, conservar las 24 correcciones de seguridad del TP4 y corregir las fallas nuevas
25 a 32. Toda la documentación, las specs, los mensajes de error y los commits van en castellano.

## Principios fundamentales

### I. Especificación primero (SDD)

- Ninguna funcionalidad ni corrección de seguridad se implementa sin una spec en
  `specs/NNN-nombre/` generada con Spec-Kit (`spec.md`, `plan.md`, `tasks.md`).
- Cada spec DEBE incluir: criterios de aceptación numerados `CA-1`, `CA-2`… en formato
  *Dado / Cuando / Entonces*; el fragmento de SDL que agrega o cambia; los casos de error con su
  `extensions.code`; el diseño (resolvers, servicios, loaders, validaciones Zod, riesgos de
  seguridad); y tareas chicas, cada una con el test que la cubre.
- La spec se revisa y aprueba en un PR **antes** de pedir código al agente.

Razón: el TP evalúa que la especificación sea verificable y anterior al código.

### II. TDD trazable (NO NEGOCIABLE)

- Cada `CA-n` se convierte en al menos un test cuyo nombre lo referencia
  (por ejemplo, `CA-3: rechaza cantidad 0 con BAD_USER_INPUT`).
- El historial de cada spec sigue este orden, en commits separados:
  `spec: NNN nombre` → `test: NNN nombre (rojo)` → `feat: NNN nombre (verde)` →
  `refactor: NNN nombre` (opcional). Nunca se mezcla el test rojo con el código que lo pone verde.
- El agente NUNCA modifica un test para que pase. Si un test está mal, primero se corrige la spec
  en un commit propio y recién después el test.
- Los tests funcionales y de seguridad del TP4 que siguen teniendo sentido se migran, no se borran;
  todo test eliminado se justifica en el PR.

Razón: la rúbrica exige TDD visible en el historial y trazabilidad spec → test → código.

### III. Seguridad no negociable

- Las 24 correcciones del TP4 siguen vigentes: `npm run test:seguridad` y
  `npm run check:security` DEBEN quedar en verde en cada PR.
- SQL siempre parametrizado (`$1, $2…`); nunca se concatenan valores del usuario.
- La autorización se controla en cada resolver y en cada campo sensible (por ejemplo,
  `Mesa.pedidos`), nunca solo en el front ni en la query raíz.
- Límites obligatorios: profundidad máxima 6, límite de costo por operación y `limit` máximo en
  listas, límite de alias por operación, batching deshabilitado o con máximo 5 operaciones, body de
  hasta 100 KB, rate limit de login contado por intento.
- En `NODE_ENV=production`: introspección desactivada, sin Sandbox ni Playground, y sin
  sugerencias del tipo «¿Quisiste decir…?».
- `formatError` nunca expone stack trace, SQL ni detalle interno. Un error esperado
  (`BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`) nunca termina
  como `INTERNAL_SERVER_ERROR`.
- El front envía los valores del usuario siempre en `variables`, nunca interpolados en el texto de
  la operación, y muestra los mensajes con `textContent`.

Razón: la migración no puede reabrir fallas del TP4 y GraphQL agrega superficie de ataque propia.

### IV. El dominio no se mueve

- GraphQL es otra puerta al mismo dominio: base de datos, `src/services/` y reglas de negocio se
  conservan.
- Los resolvers son delgados: validan la entrada con Zod (un error de Zod se convierte en
  `BAD_USER_INPUT` con mensaje legible), controlan el rol y llaman a `services/`.
- El precio sale únicamente de `calcularPrecio()`; ni la API ni el front recalculan precios ni
  totales por su cuenta.
- Sin N+1: toda relación (`Pedido.mesa`, `Pedido.items`, `ItemPedido.producto`, `Mesa.pedidos`) se
  resuelve con DataLoader, y un test cuenta las consultas SQL para demostrarlo.

Razón: separar transporte y dominio mantiene la lógica testeable y evita regresiones.

### V. Tipado estricto

- TypeScript con `"strict": true` y sin `any`, también en resolvers y tests.
- El SDL (`src/graphql/schema.graphql`) es la única fuente de verdad: los tipos de resolvers se
  generan con GraphQL Code Generator (`npm run codegen`) y no se editan a mano.
- Toda operación del front lleva nombre (`mutation CrearPedido…`) y se define como constante.

Razón: un esquema tipado de punta a punta detecta errores de contrato antes de ejecutar.

### VI. Pirámide de tests

- Unitarios (Vitest): validaciones Zod, transiciones de estado del pedido, helper de roles y
  `formatError`.
- Resolvers (Vitest + `server.executeOperation`): cada query y mutación con caso feliz y casos de
  error verificando `extensions.code`, con contextos de anónimo, cliente, barista y admin.
- Integración HTTP (Vitest + Supertest contra `POST /graphql`): cookie de sesión, `csrfPrevention`,
  límite de tamaño, batching y conteo de consultas SQL.
- Seguridad (`npm run test:seguridad`): batería del TP4 migrada y al menos un test por falla 25–32.
- E2E (Playwright): al menos dos recorridos con la API real, con reset y seed antes de cada test.
- `npm test` corre unitarios, resolvers e integración **sin Docker**, con una base en memoria
  (PGlite).

Razón: muchos tests rápidos abajo y pocos E2E arriba dan confianza sin volver lenta la suite.

## Restricciones técnicas

- Node.js 20 o superior, Express 4, Apollo Server 4 (`@apollo/server`) montado con
  `expressMiddleware`, graphql 16. Las versiones se fijan en `package.json`.
- Estructura: `src/graphql/schema.graphql`, `src/graphql/resolvers/` (un archivo por tipo),
  `src/graphql/contexto.ts`, `src/graphql/loaders.ts` y `src/graphql/seguridad.ts`.
- Toda la API vive en `POST /graphql`; las mutaciones nunca se aceptan por `GET`. Las únicas rutas
  REST que se conservan son `POST /api/admin/imagenes` y `GET /api/salud`.
- La sesión con cookie del TP4 (`src/middleware/sesion.ts`) se conserva; el contexto de GraphQL lee
  el usuario desde ella.
- Las mutaciones `resetear` y `sembrar` existen solo con `NODE_ENV=test`.
- `docker compose up -d --build` sigue levantando todo, y la base usa un usuario propio con
  contraseña (falla 24).
- En el front, un único módulo (`public/js/graphql.js`) hace `fetch`.

## Flujo de trabajo y calidad

- Una rama por spec, `feature/NNN-nombre`, creada desde `dev`; PR a `dev` revisado por **otro**
  integrante; al final, `dev` → `main`.
- Antes de abrir un PR DEBEN pasar: `npm run typecheck`, `npm test`, `npm run test:seguridad` y
  `npm run check:security` (y `npm run test:e2e` cuando la spec toque el front).
- Los commits generados con un agente llevan su trailer `Co-Authored-By`.
- Agentes admitidos: OpenCode (predeterminado) y Claude Code. Ambos leen las mismas reglas desde
  `AGENTS.md` y usan los mismos comandos de Spec-Kit.
- Las sesiones relevantes del agente se exportan a `docs/sesiones/`, y los errores del agente que se
  detecten se registran en `USO-DE-IA.md`.
- `ROADMAP.md` es la fuente del estado de cada fase y spec.

## Gobernanza

- Esta constitución prevalece sobre cualquier otra práctica del proyecto. `AGENTS.md` la resume
  para los agentes y no puede contradecirla.
- Las enmiendas se proponen en un PR propio, aprobado por otro integrante, con el motivo del cambio.
- Versionado semántico: MAJOR si se elimina o redefine un principio; MINOR si se agrega un principio
  o sección o se amplía una regla; PATCH para aclaraciones y redacción.
- Cada revisión de PR verifica el cumplimiento de los principios; cualquier excepción se justifica
  por escrito en el PR.

**Versión**: 1.0.0 | **Ratificada**: 2026-12-07 | **Última enmienda**: 2026-12-07
