# Especificación: 008 · Sesión por GraphQL (login, logout y yo)

**Rama**: `feature/008-sesion`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ramiro Stallone

**Depende de**: 001 (`yo` y contexto). **La usan**: 012 (alias y rate limit), 019 a 022 (front).

**Entrada**: iniciar y cerrar sesión por GraphQL con la misma cookie `sid` del TP4, sin revelar si
falló el usuario o la contraseña y con un límite de intentos que cuenta **cada** intento de login,
también cuando vienen varios en una sola petición.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Iniciar sesión (Prioridad: P1)

**Prueba independiente**: `mutation Login` con `barista` / `cafe123`, y después `query Yo` con la
cookie recibida.

**Criterios de aceptación**:

- **CA-1**: **Dado** un usuario barista existente, **cuando** ejecuta
  `login(usuario: "…", contrasena: "…")` con datos correctos, **entonces** recibe
  `{ id, usuario, rol: BARISTA }` y la respuesta HTTP trae las cookies `sid` (HttpOnly, SameSite=Lax)
  y `csrf`.
- **CA-2**: **Dado** la cookie recibida en CA-1, **cuando** consulta `yo` enviando el token anti-CSRF,
  **entonces** recibe el mismo usuario.
- **CA-3**: **Dado** un cliente que ya tenía una sesión, **cuando** inicia sesión de nuevo,
  **entonces** recibe un `sid` distinto y el anterior deja de servir (`yo` con la cookie vieja es
  `null`): no hay fijación de sesión.
- **CA-4**: **Dado** la respuesta de `login`, **cuando** se inspecciona, **entonces** no contiene la
  contraseña ni su hash (el tipo `Usuario` no los tiene).

### Historia 2 · El error no revela qué falló (Prioridad: P1)

**Criterios de aceptación**:

- **CA-5**: **Dado** un usuario existente con contraseña incorrecta, **cuando** intenta iniciar
  sesión, **entonces** recibe `UNAUTHENTICATED` con «Usuario o contraseña incorrectos.» y no se crea
  sesión.
- **CA-6**: **Dado** un usuario que no existe, **cuando** intenta iniciar sesión, **entonces** recibe
  exactamente el mismo código y mensaje que en CA-5 (falla 17).
- **CA-7**: **Dado** `usuario` o `contrasena` vacíos, o de más de 80 y 200 caracteres
  respectivamente, **cuando** intenta iniciar sesión, **entonces** recibe el mismo error que en CA-5
  y el intento cuenta para el límite.

### Historia 3 · Límite de intentos por intento, no por petición (Prioridad: P1)

**Criterios de aceptación**:

- **CA-8**: **Dado** 5 intentos fallidos seguidos contra la misma cuenta, **cuando** se hace el
  sexto (aunque la contraseña sea correcta), **entonces** recibe `TOO_MANY_REQUESTS` con
  «Demasiados intentos. Probá de nuevo en unos minutos.» y no se crea sesión.
- **CA-9**: **Dado** una sola petición con 6 alias de `login` a la misma cuenta con contraseñas
  incorrectas (`a1: login(…) a2: login(…) …`), **cuando** se ejecuta, **entonces** la respuesta
  trae un único error `UNAUTHENTICATED` y cuenta exactamente **un** intento: como `login` devuelve
  `Usuario!`, el primer error anula la mutación y los alias siguientes no se ejecutan. Después de
  5 peticiones así, la sexta responde `TOO_MANY_REQUESTS`. Los alias no multiplican los intentos
  (falla 26). Se usan 6 alias para quedar por debajo del límite de alias que fija la 012.
- **CA-10**: **Dado** 5 intentos fallidos desde la misma IP contra cuentas distintas, **cuando** se
  hace el sexto contra otra cuenta, **entonces** recibe `TOO_MANY_REQUESTS` (límite por IP).
- **CA-11**: **Dado** una cuenta con 3 intentos fallidos, **cuando** inicia sesión correctamente,
  **entonces** su contador por cuenta vuelve a cero.
- **CA-12**: **Dado** una cuenta bloqueada, **cuando** pasan los 15 minutos de la ventana,
  **entonces** puede volver a intentar (se prueba con un reloj inyectable, sin esperar).

### Historia 4 · Cerrar sesión (Prioridad: P1)

**Criterios de aceptación**:

- **CA-13**: **Dado** un usuario con sesión, **cuando** ejecuta `logout` con el token anti-CSRF,
  **entonces** recibe `true`, la respuesta borra las cookies `sid` y `csrf`, y la cookie vieja ya no
  sirve (`yo` es `null`).
- **CA-14**: **Dado** un anónimo, **cuando** ejecuta `logout`, **entonces** recibe `true` (es
  idempotente).
- **CA-15**: **Dado** un usuario con sesión, **cuando** ejecuta `logout` **sin** el token anti-CSRF,
  **entonces** recibe HTTP 403 y la sesión sigue activa (falla 8).
- **CA-16**: **Dado** las operaciones `login` y `logout`, **cuando** se invocan, **entonces** ya no
  responden `NOT_IMPLEMENTED`.

### Casos borde

- `usuario` con otra capitalización (`BARISTA`): la búsqueda es exacta, así que falla con el mensaje
  genérico; el contador por cuenta normaliza a minúsculas para no permitir saltear el límite
  cambiando mayúsculas.
- Login con sesión previa y sin token anti-CSRF → 403 del middleware del TP4 (el login no es una ruta
  exenta en `/graphql`).

## Requisitos *(obligatorio)*

- **FR-001**: `login` MUST usar `usuarios.service.autenticar()` (bcrypt con hash señuelo) y la sesión
  de `src/middleware/sesion.ts` (`crearSesion`, `destruirSesion`).
- **FR-002**: Todo fallo de credenciales MUST responder `UNAUTHENTICATED` con el mismo mensaje.
- **FR-003**: Cada ejecución del resolver `login` MUST contar como un intento: 5 fallos por cuenta o
  por IP en 15 minutos bloquean durante 15 minutos con `TOO_MANY_REQUESTS`.
- **FR-004**: Un login exitoso MUST destruir la sesión anterior antes de crear la nueva y reiniciar el
  contador de la cuenta.
- **FR-005**: `logout` MUST destruir la sesión en el servidor y borrar las cookies.
- **FR-006**: El contexto de GraphQL MUST ofrecer a los resolvers una forma de iniciar y cerrar la
  sesión y la IP de la petición, sin exponer `req`/`res` completos.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Usuario { id: ID!  usuario: String!  rol: Rol! }

type Query { yo: Usuario }

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
}
```

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Credenciales incorrectas, usuario inexistente o datos vacíos/largos | `UNAUTHENTICATED` | «Usuario o contraseña incorrectos.» | CA-5 a CA-7 |
| Demasiados intentos (cuenta o IP) | `TOO_MANY_REQUESTS` | «Demasiados intentos. Probá de nuevo en unos minutos.» | CA-8 a CA-10 |
| `logout` con sesión sin token | HTTP 403 (TP4) | «Token anti-CSRF inválido o ausente.» | CA-15 |

## Riesgos de seguridad

- **Falla 17 (enumeración de usuarios)**: mismo mensaje y mismo tiempo (hash señuelo) para usuario
  inexistente y contraseña errónea (CA-5, CA-6).
- **Fuerza bruta y falla 26 (alias)**: el límite se cuenta en el resolver, no por petición HTTP: cada
  ejecución de `login` es un intento. Además, como `login` es no nulo, una petición con 100 alias
  incorrectos se corta en el primer error y solo gasta un intento (CA-9).
- **Fijación de sesión**: se regenera el `sid` en cada login (CA-3).
- **Falla 8 (CSRF)**: `logout` y `login` con sesión previa pasan por `verificarCsrf` (CA-15).
- **Contadores en memoria**: se pierden al reiniciar y no se comparten entre instancias. Se acepta
  para el TP (una sola instancia), como en el TP4.

## Criterios de éxito

- **SC-001**: Los 6 tests de `tests/auth.test.ts` del TP4 tienen su equivalente GraphQL en verde.
- **SC-002**: La batería `tests/seguridad-fuerza-bruta.test.ts` tiene su equivalente GraphQL (CA-8 a
  CA-10).

## Supuestos

- Los contadores de GraphQL son independientes de los de la ruta REST, que se elimina al cierre de la
  Fase 2.
- El nombre visible (`nombre`) sigue guardado en la sesión, aunque el contrato no lo expone.
