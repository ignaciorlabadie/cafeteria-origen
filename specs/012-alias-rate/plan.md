# Plan técnico: 012 — Abuso de alias y rate limit por intento

## Enfoque

Dos controles independientes: una regla de validación que cuenta alias antes de ejecutar y un
contador por intento consultado dentro del resolver de login.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/seguridad.ts` | `limiteDeAlias` y `MAX_ALIAS` |
| `src/graphql/rate-limit.ts` | Contador por cuenta e IP |
| `src/graphql/resolvers/mutation.ts` | Consulta el rate limit en `login` |
| `src/graphql/servidor.ts` | Engancha la regla de alias |
| `scripts/check-security.ts` | GQL-02 |
| `tests/seguridad-graphql/alias.test.ts` | CA-1, CA-2, CA-3 |
| `tests/seguridad-graphql/rate-limit.test.ts` | CA-4 a CA-7 |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Integración | `tests/seguridad-graphql/alias.test.ts` | CA-1, CA-2 |
| Unitario | `tests/seguridad-graphql/alias.test.ts` | CA-3 (espía de bcrypt) |
| Integración | `tests/seguridad-graphql/rate-limit.test.ts` | CA-4, CA-5, CA-6 |
| Unitario | `tests/rate-limit.test.ts` | CA-7 |
| Estático | `scripts/check-security.ts` | CA-8 |

El tiempo de la ventana se prueba con `vi.setSystemTime` o inyectando un reloj en el contador.

## Riesgos

- Contar alias en todos los niveles rechaza operaciones legítimas; solo se cuentan los campos raíz.
- El límite debe aplicar antes de la ejecución; una regla de validación lo garantiza.
- Un contador global entre tests produce falsos positivos; exponer `resetearRateLimit()` en test.

## Orden de commits

1. `spec: 012 alias rate`
2. `test: 012 alias rate (rojo)`
3. `feat: 012 alias rate (verde)`
4. `refactor: 012 alias rate` (opcional)
