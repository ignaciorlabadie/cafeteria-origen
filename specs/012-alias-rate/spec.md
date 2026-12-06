# Especificación: 012 — Abuso de alias y rate limit por intento (fallas 26 y 12)

**Rama**: `feature/012-alias-rate`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Fallas del PDF**: 26 — Abuso de alias · 12 — Fuerza bruta
**Depende de**: 001 (servidor), 008 (login)

## 1. Contexto

Una sola petición puede traer cien `login` con alias distintos y esquivar un límite de intentos
contado por petición HTTP. La corrección tiene dos partes:

1. un límite de alias por operación;
2. un límite de intentos contado **por intento de login**, no por request.

El límite por IP del TP4 se conserva, pero se suma el conteo por cuenta y por intento.

## 2. Criterios de aceptación

### CA-1 — Límite de alias

- **Dado** una operación con más de 10 alias en total: en la raíz, en campos anidados o dentro de
  fragmentos.
- **Cuando** se envía a `/graphql`.
- **Entonces** se rechaza con `TOO_MANY_REQUESTS` antes de ejecutar ningún resolver.
- **Y** también se rechaza si repite más de 10 veces el mismo campo raíz con alias distintos
  (`a1: login(...) … a11: login(...)`).

### CA-2 — Alias dentro del límite

- **Dado** una operación con 10 alias o menos.
- **Cuando** se ejecuta.
- **Entonces** funciona normalmente.

### CA-3 — Cien login con alias

- **Dado** una operación con 100 `login` alias y credenciales inválidas.
- **Cuando** se envía.
- **Entonces** devuelve un único error de límite.
- **Y** `bcrypt.compare` no se ejecuta ninguna vez (se espía el servicio).

### CA-4 — Rate limit por intento

- **Dado** 5 intentos fallidos en 15 minutos para la misma cuenta, repartidos entre alias (dentro
  del límite de CA-1) o entre requests.
- **Cuando** llega el sexto intento.
- **Entonces** devuelve `TOO_MANY_REQUESTS` incluso si la contraseña es correcta.
- **Y** al vencer la ventana de 15 minutos vuelve a aceptar.

### CA-5 — Login correcto bajo el umbral

- **Dado** 4 fallos previos.
- **Cuando** el quinto intento es correcto.
- **Entonces** inicia sesión.

### CA-6 — Mensaje genérico

- **Dado** un intento bloqueado.
- **Cuando** se inspecciona el error.
- **Entonces** el mensaje no revela si la cuenta existe ni cuántos intentos quedan.

### CA-7 — Por cuenta y por IP

- **Dado** un ataque que reparte intentos entre varias IPs contra una cuenta.
- **Cuando** se superan 5 fallos de la cuenta.
- **Entonces** la cuenta se bloquea igual.
- **Y** un ataque desde una IP contra muchas cuentas se limita al superar 20 fallos de esa IP.
- **Y** el umbral por IP es más alto que el de cuenta porque los clientes de la cafetería comparten
  la IP pública del wifi (NAT): con 5 por IP, un solo cliente que se equivoca bloquearía a todos.

### CA-8 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-02.
- **Entonces** falla si no hay límite de alias o si el rate limit está solo en el middleware REST.

## 3. Contrato SDL

No cambia.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Más de 10 alias | `TOO_MANY_REQUESTS` | `La operación tiene demasiados alias.` |
| Sexto intento de login | `TOO_MANY_REQUESTS` | `Demasiados intentos. Probá de nuevo más tarde.` |
| Credenciales inválidas bajo el umbral | `UNAUTHENTICATED` | `Usuario o contraseña incorrectos.` |

## 5. Diseño

### Alias

- Regla de validación (`ValidationRule` en `seguridad.ts`) que recorre la operación y cuenta
  **cada `Field` con `alias`**, incluidos los anidados y los que vienen de fragmentos (se siguen los
  `FragmentSpread`). Si supera `MAX_ALIAS = 10`, reporta un `GraphQLError` con
  `extensions.code = 'TOO_MANY_REQUESTS'`, que `formatError` conserva (no lo pisa con el
  `BAD_USER_INPUT` genérico de validación).
- Se evalúa antes de resolver, así ningún `login` llega a `bcrypt`.

### Rate limit por intento

- `src/graphql/rate-limit.ts` con un contador en memoria:
  - claves `cuenta:<usuario>` (5 fallos) e `ip:<ip>` (20 fallos), ventana de 15 minutos;
  - se consulta **dentro** del resolver de `login`, una vez por intento.
- El middleware REST `express-rate-limit` se retira de `auth.routes.ts` cuando la ruta de login se
  retira en 019; hasta entonces, el resolver tiene su propio contador para GraphQL.
- Una respuesta correcta limpia el contador de la cuenta.

### Validación con Zod

- El contador recibe el `usuario` normalizado (`trim`, minúsculas) y la IP de `req`.
- Un bloqueo se lanza antes de llamar a `usuarios.autenticar`.

### Riesgos de seguridad

- Contar por request deja pasar 100 logins en una sola petición.
- Contar por alias sin ejecutar no debe incrementar el contador de la cuenta cien veces: el límite
  de alias corta antes.
- El mensaje no debe distinguir cuenta existente, inexistente o bloqueada.
- El contador en memoria se reinicia al reiniciar el proceso; se documenta como suficiente para el
  TP y se anota Redis para producción.

## 6. Autorización

- `login` sigue siendo público.
- Un usuario bloqueado no obtiene sesión aunque la contraseña sea correcta.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Regla de alias antes de ejecutar.
2. Contador por intento en el resolver de login.
3. GQL-02.
4. Tests de CA-1 a CA-8.

## 8. Fuera de alcance

- CAPTCHA.
- Bloqueo persistente en base.
- Rate limit distribuido con Redis.

## 9. Decisiones y preguntas resueltas

- Máximo 10 alias por operación, contando todos los niveles y fragmentos.
- 5 fallos / 15 minutos por cuenta y 20 fallos / 15 minutos por IP.
- El contador se consulta por intento de login, no por request.
