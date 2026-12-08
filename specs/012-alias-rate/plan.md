# Plan de implementación: 012 · Límite de alias y rate limit por intento (falla 26)

**Rama**: `feature/012-alias-rate` | **Fecha**: 2026-12-08 | **Spec**: [spec.md](./spec.md)

## Resumen

Escribir una regla de validación propia, `limiteDeAlias(ALIAS_MAXIMO)`, sumarla a
`reglasDeValidacion` y hacer que `formatError` respete su mensaje también en producción. El rate
limit por intento ya está en la 008; acá solo se prueba su caso límite.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | límite antes de ejecutar, en todos los entornos, con mensaje fijo |
| V · Tipado | la regla es un `ValidationRule` de graphql 16, sin `any` |
| Sin dependencias nuevas | la regla se escribe con `graphql` (ya instalada) |

## Estructura

```text
src/graphql/seguridad.ts                 # CAMBIA: ALIAS_MAXIMO, limiteDeAlias(), reglasDeValidacion, TRADUCCIONES
scripts/check-security.ts                # CAMBIA: controles GQL-09 y GQL-10
package.json                             # CAMBIA: test:seguridad incluye el test nuevo
tests/graphql/seguridad-alias.test.ts    # NUEVO: CA-1 a CA-9
SEGURIDAD-GRAPHQL.md                     # CAMBIA: falla 26 (cierre)
```

## Decisiones

**D1 · Regla propia.** No hay una dependencia instalada que cuente alias, y agregar una no lo pide
el enunciado. `limiteDeAlias(maximo)` devuelve un `ValidationRule` que, al salir del `Document`,
recorre cada `OperationDefinition` y reporta un `GraphQLError` con el mensaje fijo si supera el
máximo. Se reporta un error por operación como mucho.

**D2 · Conteo con fragmentos (CA-3, casos borde).** `alias(selecciones)` suma 1 por cada campo con
`alias` y recorre su `selectionSet`, los fragmentos en línea y los `...Fragmento`. El total de cada
fragmento nombrado se calcula una sola vez y se guarda (memo), así que una bomba de fragmentos no se
expande: solo se suman números. Un fragmento que está en cálculo cuenta 0 la segunda vez, para
cortar ciclos; el ciclo igual lo rechaza `NoFragmentCyclesRule`. Un fragmento que no existe cuenta
0, porque ese error lo reporta `KnownFragmentNamesRule`.

**D3 · Mensaje en producción (CA-8).** La 017 reemplaza en producción todo
`GRAPHQL_VALIDATION_FAILED` por «La consulta no es válida.», salvo los mensajes de `TRADUCCIONES`.
Se agrega una entrada con el patrón `/^La consulta supera la cantidad máxima de alias permitida/` y
el mismo mensaje, para que se respete en todos los entornos (igual que la 013).

**D4 · Orden de las reglas.** `reglasDeValidacion = [depthLimit(PROFUNDIDAD_MAXIMA),
limiteDeAlias(ALIAS_MAXIMO)]`. Si una operación viola las dos, se reportan los dos errores; los
tests miran el error de alias por mensaje, no por posición, salvo en los casos con un único error.

**D5 · CA-4 y CA-9 (login).** Se usan el arnés y una cuenta propia del test
(`gql_alias_barista`), con `reiniciarIntentos()` antes de cada caso. CA-4 manda 6 veces 11 alias y
después un login correcto. CA-9 manda 5 veces 10 alias incorrectos y después uno correcto, que tiene
que responder `TOO_MANY_REQUESTS`. CA-9 ya pasa con la 008: queda como prueba de que el límite de
alias y el rate limit funcionan juntos.

**D6 · Controles.** `GQL-09` (tipo `presente`, `src/graphql/seguridad.ts`, patrón
`/limiteDeAlias\(ALIAS_MAXIMO\)/`) y `GQL-10` (`/ALIAS_MAXIMO\s*=\s*10\b/`). La 014 y la 016 usan
los números siguientes.

## Riesgos

- Que alguien escriba una pantalla con más de 10 alias. Mitigación: el límite es una constante y el
  error es claro; se sube con una corrección de spec.
- Que la 014 (costo) cuente alias de otra forma. Mitigación: no se pisan; cada regla tiene su
  mensaje y su constante.

## Verificación

`npm run test:seguridad`, `npm test` (la 008 sigue en verde), `check:security`; a mano con `curl` y
`query Once` contra Docker.
