# Plan técnico: 008 — Sesión

## Enfoque

Reutilizar la sesión en memoria y las cookies del TP4, moviendo el login y el logout a resolveres
delgados. El contexto relee el usuario de la base para reflejar cambios de rol.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | `Usuario`, `Query.yo`, `Mutation.login/logout` |
| `src/graphql/contexto.ts` | Relee el usuario por id |
| `src/graphql/resolvers/query.ts` | `yo` |
| `src/graphql/resolvers/mutation.ts` | `login`, `logout` |
| `src/services/usuarios.service.ts` | `obtenerPorId` |
| `tests/graphql/sesion.test.ts` | CA-1 a CA-10 |
| `tests/e2e/sesion.spec.ts` | CA-11 (cookie de punta a punta) |

## Cambios de esquema o datos

Ninguno. Se mantienen `usuarios` y la sesión en memoria.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/sesion-contexto.test.ts` | CA-6, CA-7, CA-8 |
| Integración | `tests/graphql/sesion.test.ts` | CA-1 a CA-5, CA-9, CA-10 |
| Seguridad | `tests/graphql/sesion.test.ts` | CA-2, CA-3, CA-4 |
| E2E | `tests/e2e/sesion.spec.ts` | CA-11 (cookie de punta a punta) |

La expiración (CA-8) se prueba manipulando `Date.now` con `vi.setSystemTime` o llamando
directamente a `obtenerSesion` con un reloj falso.

## Riesgos

- Supertest debe ser un agente para conservar cookies entre login y `yo`.
- La cookie `Secure` no viaja por HTTP en test; se verifica la cabecera, no el envío.
- Releer el usuario en el contexto puede devolver `null` si el usuario fue borrado; el resolver
  debe tolerarlo.
- El E2E corre en `NODE_ENV=test` y por HTTP: verificar `HttpOnly` y `SameSite=Lax` en la cabecera,
  pero no exigir `Secure` en test.
- El E2E necesita `resetear` y `sembrar` en `beforeEach`; `playwright.config.ts` se crea en 001 y
  los datos de `sembrar` en 004. Acá solo se consumen.

## Orden de commits

1. `spec: 008 sesion`
2. `test: 008 sesion (rojo)`
3. `feat: 008 sesion (verde)`
4. `refactor: 008 sesion` (solo si hace falta)
