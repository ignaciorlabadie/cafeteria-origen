# Plan de implementación: 014 · Costo máximo y `limit` en las listas (falla 28)

**Rama**: `feature/014-costo` | **Fecha**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

## Resumen

Dos piezas independientes:

1. **Paginación**: `limit` y `offset` en cinco listas, validados con Zod en el resolver y aplicados en
   SQL con `LIMIT`/`OFFSET` parametrizados.
2. **Costo**: una función pura `calcularCosto(esquema, documento, operación, variables)` en
   `seguridad.ts` y un plugin de Apollo que la llama en `didResolveOperation` (antes de ejecutar) y
   rechaza la operación con `TOO_MANY_REQUESTS` si supera `COSTO_MAXIMO`.

Sin dependencias nuevas.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| I · SDD | SDL, `CA-n` y errores en `spec.md`; el SDL de la 001 se actualiza en el rojo (D6) |
| II · TDD trazable | rojo = tests de costo, paginación y la función pura; verde = plugin + `limit` |
| III · Seguridad | costo antes de ejecutar y antes de autorizar; `limit` parametrizado (fallas 1–4) |
| IV · Dominio | los servicios reciben `limite`/`desplazamiento`; los resolvers solo validan |
| V · Sin `any` | tipos de `graphql` (`GraphQLSchema`, `OperationDefinitionNode`) y los generados |
| VI · Pirámide | unitario (`calcularCosto`), resolvers (paginación) e HTTP (estado 400) |

## Estructura

```text
src/graphql/schema.graphql                 # CAMBIA: limit y offset en 5 campos (spec, Contrato)
src/graphql/generated/                     # REGENERA: npm run codegen
src/graphql/seguridad.ts                   # CAMBIA: constantes, calcularCosto, pluginDeCosto
src/graphql/servidor.ts                    # CAMBIA: plugins incluye pluginDeCosto en todos los entornos
src/graphql/validacion.ts                  # CAMBIA: paginacionSchema
src/graphql/resolvers/Query.ts             # CAMBIA: productos, pedidos, resenas, usuarios validan y pasan la página
src/graphql/resolvers/Mesa.ts              # CAMBIA: pedidos valida y pasa la página
src/services/catalogo.service.ts           # CAMBIA: listar acepta { limite, desplazamiento }
src/services/pedidos.service.ts            # CAMBIA: listarFilas acepta { limite, desplazamiento }
src/services/comentarios.service.ts        # CAMBIA: listarResenas acepta { limite, desplazamiento }
src/services/usuarios.service.ts           # CAMBIA: listar acepta { limite, desplazamiento }
scripts/check-security.ts                  # CAMBIA: controles GQL-11 y GQL-12
package.json                               # CAMBIA: test:seguridad incluye seguridad-costo.test.ts
specs/001-esquema-base/spec.md             # CAMBIA (en el rojo): SDL de referencia con limit y offset
tests/unit/costo.test.ts                   # NUEVO: la tabla de costos de la spec
tests/graphql/seguridad-costo.test.ts      # NUEVO: CA-1 a CA-8, CA-15 a CA-17
tests/graphql/paginacion.test.ts           # NUEVO: CA-9 a CA-14
SEGURIDAD-GRAPHQL.md                       # CAMBIA: falla 28
```

## Decisiones

**D1 · Plugin y no regla de validación.** Las `validationRules` de Apollo no reciben las variables,
así que `pedidos(limit: $n)` no se podría medir (CA-4). El hook `didResolveOperation` del plugin sí
tiene `request.variables`, `document`, `operation` y `schema`, y corre antes de ejecutar cualquier
resolver. Se descarta `graphql-query-complexity` porque agrega una dependencia y la regla es corta (el
mismo criterio que el límite de alias de la 012).

**D2 · Algoritmo.** Recorrido recursivo de la selección con el tipo padre:

```ts
costoDeSeleccion(seleccion, tipoPadre): number
  para cada campo (saltea los que empiezan con "__"):
    definicion = tipoPadre.getFields()[nombre]
    tipo = getNamedType(definicion.type); esLista = isListType(getNullableType(definicion.type))
    hijos = campo.selectionSet ? costoDeSeleccion(campo.selectionSet, tipo) : 0
    si es escalar/enum: 0
    si no es lista: 1 + hijos
    si es lista: n × (1 + hijos), con n = tieneArgumentoLimit ? acotar(valorDeLimit) : TAMANIO_LISTA_SIN_LIMIT
  fragmento en línea: costoDeSeleccion(selección, tipo de la condición o tipoPadre)
  fragmento con nombre: igual, memorizado por nombre (una bomba de fragmentos no se expande)
```

`valorDeLimit` usa `valueFromAST(argumento.value, GraphQLInt, variables)`; `null` o `undefined` →
`LIMIT_POR_DEFECTO`. `acotar(n) = min(max(n, 1), LIMIT_MAXIMO)` (spec, «Cómo se calcula el costo»).
Un fragmento en ciclo o inexistente cuesta 0: esos errores ya los reporta la validación estándar,
que corre antes que el plugin.

**D3 · Error.** `new GraphQLError(MENSAJE_COSTO, { extensions: { code: 'TOO_MANY_REQUESTS', http: {
status: 400 } } })`. Sin `http.status`, Apollo 4 responde 500 a un error lanzado en
`didResolveOperation` (CA-8). `TOO_MANY_REQUESTS` ya está en `CODIGOS_ESPERADOS`, así que
`formatError` deja pasar el mensaje en todos los entornos y la 017 no lo reemplaza. El estado 400 (y no
429) evita que un cliente reintente: la misma consulta va a costar lo mismo.

**D4 · Paginación en los servicios.** Un tipo `Pagina = { limite: number; desplazamiento: number }`
en `src/tipos.ts`. Cada servicio agrega `LIMIT $k OFFSET $k+1` al final de su `ORDER BY` existente,
con los valores como parámetros. Los servicios no conocen los valores por defecto: el resolver siempre
les pasa una página completa.

**D5 · Validación.** En `validacion.ts`:

```ts
export const paginacionSchema = z.object({
  limit: z.number().int().min(1, MSJ_LIMIT).max(LIMIT_MAXIMO, MSJ_LIMIT).nullish(),
  offset: z.number().int().min(0, 'El desplazamiento no puede ser negativo.').nullish(),
});
export function pagina(args): Pagina   // aplica LIMIT_POR_DEFECTO y 0
```

Cada resolver de lista llama a `pagina(argumentos)` antes del servicio (CA-12: sin SQL si es
inválido).

**D6 · SDL de la 001.** El test CA-2 de la 001 compara el esquema publicado con el bloque `graphql`
de `specs/001-esquema-base/spec.md`, **incluidos los argumentos**. Si ese bloque se cambiara en el PR
de esta spec, `dev` quedaría en rojo hasta el verde. Por eso se actualiza en el commit
`test: 014 costo (rojo)` (rojo esperado: el esquema todavía no tiene los argumentos) y
`schema.graphql` en el verde.

**D7 · Mesa.pedidos y la 010.** Hoy `Mesa.pedidos` llama a `listarFilas` por mesa, así que recibe la
página como `pedidos`. Si la 010 (DataLoader) se mergea antes, el loader agrupa por mesa sin límite:
en ese caso el resolver recorta el resultado del loader con `slice(desplazamiento, desplazamiento +
limite)` y la clave del loader incluye `estado`. Quien mergee segundo resuelve el conflicto así, sin
cambiar los tests de ninguna de las dos specs.

**D8 · Controles estáticos.** `GQL-11` (tipo `presente`, `src/graphql/servidor.ts`, patrón
`/pluginDeCosto/`) y `GQL-12` (tipo `presente`, `src/graphql/seguridad.ts`, patrón
`/COSTO_MAXIMO = 10000/` y `/LIMIT_MAXIMO = 100/`).

## Modelo de datos

Sin cambios en tablas. `Pagina` es un tipo de TypeScript, no una tabla.

## Riesgos

- **Pantallas que dependen de "todo"**: el panel admin listaba todos los pedidos y usuarios. Con 50
  por defecto, si hay más, la 021 tiene que pasar `limit`/`offset`. Se deja anotado en la 021.
- **Costo subestimado**: un campo nuevo de lista sin `limit` cuenta 20. Quien agregue una lista que
  crece con los datos tiene que darle `limit` (lo controla la revisión del PR, no un test).
- **Orden del plugin**: debe registrarse en todos los entornos, no solo en producción (hoy `plugins`
  solo tiene la landing page en producción). Lo cubre CA-1 en test y `GQL-11`.

## Verificación

```bash
npm run codegen && npm run typecheck
npm test                  # paginacion.test.ts, costo.test.ts y el CA-2 de la 001
npm run test:seguridad    # seguridad-costo.test.ts
npm run check:security    # GQL-11, GQL-12
```

A mano: `curl` con `query Cara` contra `localhost` → 400 y el error de CA-1.
