# Especificación: 011 · Introspección y landing page cerradas en producción (falla 25)

**Rama**: `feature/011-introspeccion`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ignacio

**Depende de**: 001.

**Entrada**: en producción nadie puede descargar el esquema completo ni abrir el Sandbox de Apollo.
En desarrollo y en test la introspección sigue disponible para trabajar y para generar tipos.

## Situación actual (medida el 07/12 contra la app en Docker, `NODE_ENV=development`)

- `{ __schema { types { name } } }` responde 200 con todos los tipos del esquema.
- `GET /graphql` con `Accept: text/html` devuelve la landing page de Apollo, que carga scripts de
  `apollo-server-landing-page.cdn.apollographql.com` y `embeddable-sandbox.cdn.apollographql.com`.
- La configuración depende del valor por defecto de Apollo, no de una decisión explícita del código.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Un atacante no puede mapear la API en producción (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** el servidor en producción, **cuando** se envía
  `query Mapa { __schema { types { name } } }`, **entonces** la respuesta tiene un error con
  `extensions.code = GRAPHQL_VALIDATION_FAILED` y no tiene `data` con el esquema.
- **CA-2**: **Dado** el servidor en producción, **cuando** se envía `query T { __type(name: "Pedido")
  { fields { name } } }`, **entonces** también se rechaza con `GRAPHQL_VALIDATION_FAILED`.
- **CA-3**: **Dado** el servidor en producción, **cuando** se pide `query Yo { yo { __typename } }`
  o un campo normal con `__typename`, **entonces** funciona: `__typename` no es introspección del
  esquema y lo usan los clientes.
- **CA-4**: **Dado** el servidor en producción, **cuando** se hace `GET /graphql` con
  `Accept: text/html`, **entonces** la respuesta no es la landing page de Apollo: no contiene
  `apollographql.com` ni HTML de Sandbox.

### Historia 2 · En desarrollo se puede seguir explorando (Prioridad: P2)

**Criterios de aceptación**:

- **CA-5**: **Dado** el servidor en desarrollo o en test, **cuando** se envía la consulta de CA-1,
  **entonces** responde el esquema (la usan el arnés de la 001 y las herramientas de desarrollo).
- **CA-6**: **Dado** el código de `src/graphql/servidor.ts`, **cuando** lo revisa el checklist,
  **entonces** `introspection` y la landing page están configuradas explícitamente según el entorno
  (control `GQL-01` de `check:security`).

## Requisitos *(obligatorio)*

- **FR-001**: Con `NODE_ENV=production`, `introspection` MUST ser `false`.
- **FR-002**: Con `NODE_ENV=production`, la landing page MUST deshabilitarse
  (`ApolloServerPluginLandingPageDisabled`).
- **FR-003**: La decisión MUST tomarse en `crearServidorGraphQL()` a partir del entorno (la misma
  opción `entorno` que usa la 001 para `resetear`/`sembrar`), para poder probarla sin cambiar
  `NODE_ENV` del proceso.
- **FR-004**: `__typename` MUST seguir permitido.

## Contrato

Sin cambios en el SDL.

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| `__schema` o `__type` en producción | `GRAPHQL_VALIDATION_FAILED` | El de Apollo; en producción la 017 lo reemplaza por «La consulta no es válida.» | CA-1, CA-2 |

## Riesgos de seguridad

- **Falla 25**: con la introspección abierta, un atacante obtiene todas las operaciones (incluidas
  las de administración) y sus argumentos sin adivinar nada.
- **No alcanza solo con esto**: aun sin introspección, las sugerencias «Did you mean…?» permiten
  reconstruir el esquema campo por campo. Por eso la 017 las desactiva (falla 31).
- **Scripts de terceros**: la landing page carga JavaScript de un CDN externo en el mismo origen.

## Criterios de éxito

- **SC-001**: 0 tipos del esquema obtenibles por introspección en producción.
- **SC-002**: `SEGURIDAD-GRAPHQL.md` documenta la falla 25 con el antes (medido arriba) y el después.

## Supuestos

- `docker-compose.yml` sigue con `NODE_ENV=development` (no se toca); la verificación manual en
  producción se hace con `docker compose run -e NODE_ENV=production` o con los tests.
