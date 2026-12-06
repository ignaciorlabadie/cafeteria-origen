# Tareas: 012 — Abuso de alias y rate limit por intento

## Commit 1 — `spec: 012 alias rate`

- [ ] Aprobar esta spec en un PR.
- [ ] Confirmar 10 alias (todos los niveles), 5 fallos por cuenta y 20 por IP cada 15 minutos.

## Commit 2 — `test: 012 alias rate (rojo)`

- [ ] `CA-1: más de 10 alias (raíz, anidados o en fragmentos) se rechaza antes de ejecutar`.
- [ ] `CA-2: 10 alias o menos funcionan`.
- [ ] `CA-3: 100 login con alias no ejecutan bcrypt`.
- [ ] `CA-4: el sexto intento se bloquea aunque la contraseña sea correcta`.
- [ ] `CA-5: el quinto intento correcto inicia sesión`.
- [ ] `CA-6: el mensaje de bloqueo es genérico`.
- [ ] `CA-7: el bloqueo aplica por cuenta (5) y por IP (20)`.
- [ ] `CA-8: GQL-02 detecta la ausencia de límites`.

## Commit 3 — `feat: 012 alias rate (verde)`

- [ ] Implementar la regla de alias.
- [ ] Implementar el contador por intento.
- [ ] Consultarlo en el resolver de login.
- [ ] Agregar GQL-02.
- [ ] Poner en verde CA-1 a CA-8.

## Gate antes del PR

- [ ] `npm test`
- [ ] `npm run test:seguridad`
- [ ] `npm run check:security`
- [ ] `npm run typecheck`
- [ ] `npm run codegen`
- [ ] `Co-Authored-By` en los commits del agente.
