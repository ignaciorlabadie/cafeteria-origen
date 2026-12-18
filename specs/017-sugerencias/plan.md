# Plan de implementación: 017 · Sugerencias y mensajes que reflejan la entrada (falla 31)

**Rama**: `feature/017-sugerencias` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Convertir `formatError` en una fábrica `crearFormatError(entorno)` que aplica, en este orden:
traducciones propias (013, 015) → reemplazo de mensajes de coerción (todos los entornos) → mensaje
genérico para validación y sintaxis (solo producción) → lista blanca de la 001.

## Estructura

```text
src/graphql/seguridad.ts                     # CAMBIA: crearFormatError(entorno); formatError = crearFormatError(NODE_ENV)
src/graphql/servidor.ts                      # CAMBIA: formatError: crearFormatError(entorno)
scripts/check-security.ts                    # CAMBIA: control GQL-06
package.json                                 # CAMBIA: test:seguridad
tests/graphql/seguridad-sugerencias.test.ts  # NUEVO: CA-1 a CA-9
```

## Decisiones

**D1 · Orden de las reglas en `crearFormatError(entorno)`**:

1. **Propios**: si el mensaje coincide con una entrada de `TRADUCCIONES` (013, 015), se reemplaza y
   se marca como propio.
2. **Coerción de variables**: `code === 'BAD_USER_INPUT'` y sin `path` → «El valor de una variable no
   es válido.».
3. **Coerción de literales**: `code === 'GRAPHQL_VALIDATION_FAILED'` y el mensaje coincide con
   `/cannot represent|got invalid value|does not exist in "\w+" enum|Expected value of type/` →
   «Un argumento tiene un valor inválido.».
4. **Producción**: `GRAPHQL_VALIDATION_FAILED` o `GRAPHQL_PARSE_FAILED` que no sea propio →
   «La consulta no es válida.».
5. **Lista blanca** de la 001 (con `OPERATION_RESOLUTION_FAILURE` → `BAD_REQUEST` de la 015).

**D2 · Compatibilidad con la 001.** `export const formatError = crearFormatError(process.env.NODE_ENV
?? 'development')` mantiene la firma que usan los tests CA-11 a CA-13 (FR-005).

**D3 · Pruebas.** CA-1 a CA-7 y CA-9 con `crearEjecutor({ entorno })` del arnés (para coerción de
variables también: `executeOperation` aplica la misma validación). CA-8 con `formatError` directo,
como los tests de la 001.

**D4 · Control GQL-06** (tipo `presente`, `src/graphql/seguridad.ts`, patrón
`/La consulta no es válida\./`).

## Riesgos

- Las expresiones de D1.3 dependen del texto de `graphql` 16. Si se actualiza la dependencia, CA-6 y
  CA-7 lo detectan.

## Verificación

`npm run test:seguridad`; a mano, repetir las cuatro peticiones de *Situación actual* en desarrollo y
en producción (`docker compose run -e NODE_ENV=production`).
