# Plan técnico: 017 — Sugerencias desactivadas en producción

## Enfoque

El plugin de formateo conoce el entorno y reemplaza los mensajes de validación por textos fijos en
producción. En desarrollo no cambia nada. Se implementa como `requestDidStart` →
`willSendResponse`, no como la opción `formatError` de Apollo 3.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/errores.ts` | `formatearError(error, entorno)` y plugin `formateoDeErrores(entorno)` |
| `src/graphql/servidor.ts` | Registra el plugin en `plugins` con el entorno |
| `scripts/check-security.ts` | GQL-07 |
| `tests/seguridad-graphql/errores-sugerencias.test.ts` | CA-1 a CA-5 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/graphql/errores.test.ts` | CA-3, CA-4 |
| Integración | `tests/seguridad-graphql/errores-sugerencias.test.ts` | CA-1, CA-2, CA-5 |
| Estático | `scripts/check-security.ts` | CA-6 |

Los tests comparan el mensaje literal y verifican que no aparezcan las palabras “Did you mean”,
“Quisiste decir”, nombres de tipos ni el documento enviado.

## Riesgos

- Reemplazar todos los mensajes rompe la UX de errores de dominio; solo se reemplazan los de
  validación.
- Apollo agrega `extensions.exception` por defecto; hay que borrarlo explícitamente.
- La app de producción se instancia con `crearApp('production')` de 001.

## Orden de commits

1. `spec: 017 sugerencias`
2. `test: 017 sugerencias (rojo)`
3. `feat: 017 sugerencias (verde)`
4. `refactor: 017 sugerencias` (opcional)
