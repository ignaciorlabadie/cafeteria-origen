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
| `tests/graphql/http/sesion.test.ts` | CA-11 (cookie de punta a punta, Supertest) |

## Cambios de esquema o datos

Ninguno. Se mantienen `usuarios` y la sesión en memoria.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/sesion-contexto.test.ts` | CA-6, CA-7, CA-8 |
| Integración | `tests/graphql/sesion.test.ts` | CA-1 a CA-5, CA-9, CA-10 |
| Seguridad | `tests/graphql/sesion.test.ts` | CA-2, CA-3, CA-4 |
| Integración HTTP | `tests/graphql/http/sesion.test.ts` | CA-11 (cookie de punta a punta) |

CA-3 espía `bcrypt.compare` y verifica que se llama una vez en ambos casos; no mide tiempos.

La expiración (CA-8) se prueba manipulando `Date.now` con `vi.setSystemTime` o llamando
directamente a `obtenerSesion` con un reloj falso.

## Riesgos

- Supertest debe ser un agente para conservar cookies entre login y `yo`.
- La cookie `Secure` no viaja por HTTP en test; se verifica la cabecera, no el envío.
- Releer el usuario en el contexto puede devolver `null` si el usuario fue borrado; el resolver
  debe tolerarlo.
- El test de CA-11 corre en `NODE_ENV=test` y por HTTP: verificar `HttpOnly` y `SameSite=Lax` en la
  cabecera, pero no exigir `Secure` en test.
- El login por `/graphql` ya no depende de `RUTAS_EXENTAS` de `csrf.ts`: `/graphql` completo está
  exento del double-submit desde 001.

## Orden de commits

1. `spec: 008 sesion`
2. `test: 008 sesion (rojo)`
3. `feat: 008 sesion (verde)`
4. `refactor: 008 sesion` (solo si hace falta)
