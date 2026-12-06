# Tareas: 008 — Sesión

## Commit 1 — `spec: 008 sesion`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar el mensaje genérico de credenciales.

## Commit 2 — `test: 008 sesion (rojo)`

- [ ] `CA-1: login válido devuelve el usuario y setea cookies`.
- [ ] `CA-2: la cookie sid es HttpOnly, SameSite=Lax y Secure en producción`.
- [ ] `CA-3: usuario inexistente y contraseña errónea dan el mismo error y ambos ejecutan bcrypt.compare`.
- [ ] `CA-4: login destruye la sesión previa y regenera el sid`.
- [ ] `CA-5: logout borra la sesión y es idempotente`.
- [ ] `CA-6: yo es null sin sesión y devuelve el usuario con sesión`.
- [ ] `CA-7: un cambio de rol se refleja en yo`.
- [ ] `CA-8: una sesión vencida por inactividad o vida absoluta no vale`.
- [ ] `CA-9: la respuesta nunca incluye password ni hash`.
- [ ] `CA-10: usuario o contraseña vacíos devuelven BAD_USER_INPUT`.
- [ ] `tests/graphql/http/sesion.test.ts`: `CA-11: la cookie sid viaja de punta a punta con login, yo y logout` (Supertest).

## Commit 3 — `feat: 008 sesion (verde)`

- [ ] Agregar `Usuario`, `login`, `logout` y `yo`.
- [ ] Implementar `obtenerPorId` y la relectura en el contexto.
- [ ] Implementar la regeneración de `sid` y el logout idempotente.
- [ ] Actualizar `codegen` y `typecheck`.
- [ ] Poner en verde CA-1 a CA-11.

## Commit 4 — `refactor: 008 sesion` (opcional)

- [ ] Extraer el helper `limpiarCookies`.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
