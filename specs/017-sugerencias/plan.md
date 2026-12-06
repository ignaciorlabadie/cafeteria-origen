# Plan técnico: 017 — Sugerencias desactivadas en producción

## Enfoque

Dos barreras. Si la versión instalada de Apollo la ofrece, `hideSchemaDetailsFromClientErrors`
se activa en producción. Siempre, `crearFormatError(entorno)` de 001 (opción `formatError` de Apollo
Server 4) reemplaza los mensajes de validación por textos fijos en producción. En desarrollo no
cambia nada.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/seguridad.ts` | `crearFormatError(entorno)` sanitiza validación en producción |
| `src/graphql/servidor.ts` | `formatError` y, si existe, `hideSchemaDetailsFromClientErrors: entorno === 'production'` |
| `scripts/check-security.ts` | GQL-07 |
| `tests/seguridad-graphql/errores-sugerencias.test.ts` | CA-1 a CA-5 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/graphql/errores.test.ts` | CA-3, CA-4 (`formatError` con entorno `production`) |
| Integración | `tests/seguridad-graphql/errores-sugerencias.test.ts` | CA-1, CA-2, CA-5 |
| Estático | `scripts/check-security.ts` | CA-6 |

Los tests comparan el mensaje literal y verifican que no aparezcan las palabras “Did you mean”,
“Quisiste decir”, nombres de tipos ni el documento enviado.

## Riesgos

- Reemplazar todos los mensajes rompe la UX de errores de dominio; solo se reemplazan los de
  validación.
- `formatError` no debe pisar el `TOO_MANY_REQUESTS` de las reglas de alias, profundidad y costo.
- Antes de usar `hideSchemaDetailsFromClientErrors` hay que verificar que exista en
  `@apollo/server` 4.13.0 (tipos de `ApolloServerOptions`); si no existe, `typecheck` falla y se
  queda solo con `formatError`.
- La app de producción se instancia con `crearApp('production')` de 001.

## Orden de commits

1. `spec: 017 sugerencias`
2. `test: 017 sugerencias (rojo)`
3. `feat: 017 sugerencias (verde)`
4. `refactor: 017 sugerencias` (opcional)
