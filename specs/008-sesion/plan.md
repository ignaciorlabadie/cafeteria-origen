# Plan de implementación: 008 · Sesión por GraphQL

**Rama**: `feature/008-sesion` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Extender el contexto con operaciones de sesión e IP, mover el límite de intentos a un servicio con
reloj inyectable, e implementar `login` y `logout` reutilizando `autenticar()` y las funciones de
sesión del TP4.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | mensaje único, hash señuelo, rate limit por intento, regeneración de `sid`, CSRF |
| IV · Dominio | reglas de intentos en `services/intentos.service.ts`; el resolver orquesta |
| V · Tipado | `Contexto` extendido con tipos explícitos; el arnés implementa la misma interfaz |

## Estructura

```text
src/services/intentos.service.ts   # NUEVO: límite por cuenta y por IP, reloj inyectable
src/graphql/contexto.ts            # CAMBIA: ip y sesion { iniciar, cerrar }
src/graphql/servidor.ts            # CAMBIA: context recibe { req, res }
src/graphql/resolvers/Mutation.ts  # CAMBIA: login, logout
src/graphql/resolvers/pendientes.ts
tests/graphql/arnes.ts             # CAMBIA: contextoDe() con sesión simulada e ip fija
tests/graphql/sesion.test.ts       # NUEVO: CA-4 a CA-12 y CA-14 (arnés)
tests/graphql/sesion-http.test.ts  # NUEVO: CA-1 a CA-3, CA-13, CA-15 (Supertest, cookies)
```

## Modelo

```ts
export interface ControlSesion {
  iniciar(usuario: UsuarioSesion): void;   // destruirSesion(req) + crearSesion(req, res, usuario)
  cerrar(): void;                          // destruirSesion(req) + clearCookie sid y csrf
}
export interface Contexto {
  usuario: UsuarioSesion | null;
  ip: string;                              // req.ip ?? ''
  sesion: ControlSesion;
  loaders: Loaders;
}
```

## Decisiones

**D1 · Contexto.** `crearContexto(req, res)` arma `sesion` con cierres sobre `req` y `res`. Los
resolvers nunca ven `req`/`res`. En `servidor.ts`, `context: async ({ req, res }) =>
crearContexto(req, res)`.

**D2 · Servicio de intentos.**

```ts
export const VENTANA_MS = 15 * 60 * 1000;
export const MAXIMO = 5;
export function bloqueado(cuenta: string, ip: string, ahora = Date.now()): boolean;
export function registrarFallo(cuenta: string, ip: string, ahora = Date.now()): void;
export function registrarExito(cuenta: string): void;
export function reiniciarIntentos(): void;   // para tests
```

Dos `Map<string, { fallos: number; desde: number; bloqueadoHasta: number }>` (cuenta en minúsculas
y recortada; IP). Un registro viejo (fuera de la ventana) se descarta al consultarlo. El parámetro
`ahora` permite probar CA-12 sin esperar.

**D3 · Resolver `login`.**

1. `cuenta = usuario.trim().toLowerCase()`.
2. Si `bloqueado(cuenta, ip)` → `demasiadosIntentos()` (no se consulta la base).
3. Si los largos son inválidos → `registrarFallo` + `noAutenticado` con el mensaje de login.
4. `autenticar(usuario, contrasena)`; si falla → `registrarFallo` + mismo error.
5. Si ok → `registrarExito(cuenta)`, `sesion.iniciar({ id, username, rol, nombre })`, devuelve el
   `UsuarioSesion`.

El mensaje «Usuario o contraseña incorrectos.» se agrega como constructor en `errores.ts`
(`credencialesInvalidas()`, código `UNAUTHENTICATED`).

**D4 · Alias (CA-9).** Los campos de una `mutation` se ejecutan en serie. Como `login` devuelve
`Usuario!`, un error en un alias se propaga hasta la raíz (`data: null`) y graphql-js deja de ejecutar
los alias siguientes: una petición con N alias incorrectos ejecuta el resolver una sola vez y cuenta un
solo intento. Se comprobó con graphql 16 (3 alias con `Usuario!` → 1 ejecución; con `Usuario` → 3).
La versión anterior de este plan suponía que se ejecutaban todos y la CA-9 pedía «5 + 1» en una
sola petición, algo imposible con el contrato. El contador igual vive en el resolver, así que el
límite vale por intento aunque cambie la nulabilidad.

**D5 · `logout`.** `sesion.cerrar()` y `true`, con o sin sesión.

**D6 · Arnés.** `contextoDe(perfil, opciones?)` devuelve una `sesion` que registra las llamadas
(`iniciadas: UsuarioSesion[]`, `cerradas: number`) para que los tests de resolvers verifiquen el
efecto sin HTTP, e `ip: '127.0.0.1'` salvo que se pase otra (CA-10). Es un cambio del helper, no de
ninguna aserción existente.

**D7 · Aislamiento.** `sesion.test.ts` llama a `reiniciarIntentos()` en `beforeEach`. Vitest ya
corre cada archivo en su propio proceso (`pool: 'forks'`).

## Riesgos

- **Interacción con la 012**: el límite de alias por operación que fije la 012 tiene que ser de al
  menos 6, o el test de CA-9 pasaría a fallar por validación. Si la 012 elige un límite menor,
  primero corrige esta spec (`spec: 008 corregir CA-9`).

- El cambio de `Contexto` rompe la compilación de `arnes.ts` hasta actualizarlo: se hace en el commit
  rojo junto con los tests.

## Verificación

`npm test`, `test:seguridad`; a mano: login con `curl -c cookies.txt`, `yo` con `-b cookies.txt` y
`X-CSRF-Token`, logout.
