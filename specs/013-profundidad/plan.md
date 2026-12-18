# Plan de implementación: 013 · Profundidad máxima (falla 27)

**Rama**: `feature/013-profundidad` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Agregar `depthLimit(PROFUNDIDAD_MAXIMA)` a `validationRules` del servidor y traducir su mensaje en
`formatError`.

## Estructura

```text
src/graphql/seguridad.ts                     # CAMBIA: PROFUNDIDAD_MAXIMA, reglasDeValidacion, traducción
src/graphql/servidor.ts                      # CAMBIA: validationRules: reglasDeValidacion
scripts/check-security.ts                    # CAMBIA: control GQL-03
package.json                                 # CAMBIA: test:seguridad incluye el test nuevo
tests/graphql/seguridad-profundidad.test.ts  # NUEVO: CA-1 a CA-7
```

## Decisiones

**D1 · Regla.** `export const reglasDeValidacion = [depthLimit(PROFUNDIDAD_MAXIMA)]` en
`seguridad.ts`, para que la 012 y la 014 agreguen las suyas en el mismo arreglo.

**D2 · Mensaje.** `graphql-depth-limit` reporta `'<operación>' exceeds maximum operation depth of 6`
sin `extensions.code`; Apollo le asigna `GRAPHQL_VALIDATION_FAILED`. En `formatError`, antes de la
lista blanca, una tabla de traducciones reemplaza los mensajes que coinciden con
`/exceeds maximum operation depth of \d+$/` por «La consulta supera la profundidad máxima permitida
(6).». La tabla (`TRADUCCIONES`) la reutilizan la 012 y la 014. Se descarta escribir una regla propia
porque la dependencia ya está instalada y probada.

**D3 · CA-2.** `reiniciarContador()` antes y `consultasEjecutadas() === 0` después.

**D4 · CA-5.** La consulta se genera con un bucle que alterna `mesa { … }` y `pedidos { … }`; el test
mide con `performance.now()`.

**D5 · Control GQL-03** (tipo `presente`, `src/graphql/seguridad.ts`, patrón
`/depthLimit\(PROFUNDIDAD_MAXIMA\)/`) y otro que verifica `PROFUNDIDAD_MAXIMA = 6`.

## Riesgos

- Si el orden de `formatError` cambia, la traducción podría quedar después del reemplazo genérico de
  la 017. Mitigación: la 017 respeta los mensajes de `TRADUCCIONES` (lo dice su spec).

## Verificación

`npm run test:seguridad`, `check:security`; a mano con `curl` y `query Siete`.
