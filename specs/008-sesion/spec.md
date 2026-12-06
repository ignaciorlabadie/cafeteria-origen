# Especificación: 008 — Sesión

**Rama**: `feature/008-sesion`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 8 — Sesión (fallas 12 y 17 del TP4)
**Depende de**: 001 (contexto y errores)

## 1. Contexto

`login` y `logout` reutilizan la sesión con cookie del TP4. `yo` devuelve el usuario actual o
`null`. El mensaje de error del login es el mismo si falla el usuario o la contraseña (falla 17) y
el límite de intentos se cuenta por intento, no por petición (falla 12, que se implementa y prueba
en 012).

El tipo `Usuario` de GraphQL nunca expone `password` ni el hash.

## 2. Criterios de aceptación

### CA-1 — Login válido

- **Dado** el usuario `valentina` con su contraseña sembrada.
- **Cuando** ejecuta `login(usuario: "valentina", contrasena: "...")`.
- **Entonces** devuelve `{ id, usuario, rol }`.
- **Y** setea la cookie `sid` y la cookie `csrf` como en el TP4. La `csrf` solo la usa la subida de
  imágenes; `/graphql` está exento del double-submit (001 CA-12).

### CA-2 — Cookie segura

- **Dado** un login exitoso.
- **Cuando** se inspecciona la cabecera `Set-Cookie`.
- **Entonces** `sid` es `HttpOnly`, `SameSite=Lax` y `Secure` en producción.
- **Y** el valor del `sid` es aleatorio de 64 hex y no un contador.

### CA-3 — Mensaje genérico

- **Dado** un usuario inexistente y un usuario existente con contraseña errónea.
- **Cuando** se ejecuta `login` en ambos casos.
- **Entonces** los dos devuelven `UNAUTHENTICATED` con el **mismo** mensaje
  `Usuario o contraseña incorrectos.`
- **Y** en ambos casos se ejecuta `bcrypt.compare` exactamente una vez (con el hash señuelo si el
  usuario no existe), lo que iguala el tiempo de respuesta. Se verifica con un espía, no midiendo
  tiempos, para que el test no sea inestable.

### CA-4 — Regeneración del sid

- **Dado** un agente con una sesión previa de cliente.
- **Cuando** ejecuta `login` como admin.
- **Entonces** el `sid` anterior deja de ser válido, se crea uno nuevo y la sesión previa se
  destruye (previene fijación de sesión).

### CA-5 — Logout

- **Dado** una sesión activa.
- **Cuando** ejecuta `logout`.
- **Entonces** devuelve `true`, borra la sesión del servidor y limpia las cookies.
- **Y** un segundo `logout` sin sesión también devuelve `true` (idempotente).

### CA-6 — yo

- **Dado** una petición sin cookie.
- **Cuando** consulta `yo`.
- **Entonces** `data.yo` es `null`.
- **Y** con sesión devuelve el usuario actual.

### CA-7 — Cambio de rol reflejado

- **Dado** una sesión de un usuario al que un admin le cambió el rol.
- **Cuando** ese usuario consulta `yo`.
- **Entonces** el rol devuelto es el nuevo, porque el contexto relee el usuario de la base.

### CA-8 — Expiración

- **Dado** una sesión inactiva durante más de 15 minutos, o creada hace más de 8 horas.
- **Cuando** se usa.
- **Entonces** se considera vencida y `yo` devuelve `null`.

### CA-9 — Nada de contraseñas en la respuesta

- **Dado** cualquier login o `yo`.
- **Cuando** se inspecciona la respuesta.
- **Entonces** no aparece `password`, `password_hash` ni el hash.

### CA-10 — Validación de entrada

- **Dado** un login con `usuario` vacío o de más de 40 caracteres, o `contrasena` vacía.
- **Cuando** se ejecuta.
- **Entonces** devuelve `BAD_USER_INPUT` sin consultar la base.

### CA-11 — Cookie de sesión de punta a punta (integración HTTP)

- **Dado** la app en `NODE_ENV=test` y un agente de Supertest que conserva cookies, con la base
  reiniciada.
- **Cuando** el agente ejecuta `login` por `POST /graphql`, luego `yo`, luego `logout` y otra vez
  `yo`.
- **Entonces** la cookie `sid` viaja de punta a punta, es `HttpOnly` y `SameSite=Lax` (sin `Secure`
  en test porque corre por HTTP) y `yo` devuelve el usuario mientras la sesión vive.
- **Y** después de `logout`, `yo` devuelve `null` y la cookie quedó limpia.
- **Y** el recorrido usa `/graphql`, no las rutas REST de `/api/auth/*`.
- **Y** es el test de "la cookie de sesión de punta a punta" que el PDF ubica en el nivel de
  integración HTTP (Vitest + Supertest).

## 3. Contrato SDL

```graphql
type Usuario {
  id: ID!
  usuario: String!
  rol: Rol!
}

type Query {
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Credenciales inválidas | `UNAUTHENTICATED` | `Usuario o contraseña incorrectos.` |
| `usuario` o `contrasena` vacíos o demasiado largos | `BAD_USER_INPUT` | `Ingresá usuario y contraseña.` |
| Sin sesión en `logout` | — | `true` (idempotente) |

## 5. Diseño

### Resolvers

- `Query.yo`: devuelve `contexto.usuario` (o `null`). En esta spec el contexto relee el usuario
  de la base para reflejar cambios de rol.
- `Mutation.login`: valida con Zod, llama a `usuarios.autenticar`, y si falla lanza
  `ErrorAutenticacion` genérico. Si funciona, destruye la sesión previa, llama a
  `crearSesion(req, res, usuario)` y devuelve el usuario sin password.
- `Mutation.logout`: llama a `destruirSesion(req)`, limpia la cookie `sid` y `csrf` con `res.clearCookie`
  y devuelve `true`.

### Contexto

- `contexto.ts` lee la cookie `sid`, obtiene la sesión y **vuelve a buscar el usuario en la base**
  por id para tener el rol actualizado. Si la fila ya no existe, `usuario = null`.
- Esto agrega una consulta por request; el DataLoader de 010 no aplica porque es un solo usuario.

### Servicios

- `usuarios.autenticar` ya compara siempre con un hash (señuelo incluido).
- `usuarios.obtenerPorId(id)` nuevo, parametrizado.
- `crearSesion`, `destruirSesion` y `obtenerSesion` del TP4 se conservan.

### Validación con Zod

```ts
const loginSchema = z.object({
  usuario: z.string().trim().min(1).max(40),
  contrasena: z.string().min(1).max(200),
});
```

### Riesgos de seguridad

- Falla 17: mensaje y tiempo idénticos para usuario inexistente y contraseña errónea.
- Fijación de sesión: se destruye la sesión previa y se regenera el `sid`.
- La cookie `sid` nunca es legible por JS; la `csrf` sí, para el doble envío.
- No exponer el hash ni siquiera en un campo de error.
- El rate limit por intento se implementa en 012; acá solo se documenta el gancho.
- El test de CA-11 usa Supertest contra la app real y no usa `/api/auth/*`.
- El login por `/graphql` ya no está en `RUTAS_EXENTAS` de `csrf.ts`; queda cubierto porque
  `/graphql` completo está exento del double-submit (001) y protegido por `csrfPrevention`,
  `SameSite` y `Origin`.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `login` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `logout` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `yo` | `null` | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar `login`, `logout` y `Usuario` al SDL.
2. Releer el usuario en el contexto y agregar `obtenerPorId`.
3. Implementar login/logout con cookie y regeneración de `sid`.
4. Tests de CA-1 a CA-10 y test de integración HTTP de CA-11.

## 8. Fuera de alcance

- Rate limit por intento y bloqueo (012).
- Cambio de contraseña desde el panel (009).
- Registro de usuarios nuevos (no está en el PDF).
- Recuperación de contraseña.

## 9. Decisiones y preguntas resueltas

- Credenciales inválidas devuelven `UNAUTHENTICATED` con mensaje genérico.
- El contexto relee el usuario para que un cambio de rol tenga efecto sin volver a loguearse.
- `logout` es idempotente.
- La cookie de punta a punta es requisito del PDF en el nivel de integración HTTP (Supertest), no
  en E2E.
