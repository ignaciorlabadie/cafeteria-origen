# Modelo de datos: 001 · Esquema base

Esta spec no cambia tablas. Define estructuras en memoria que usan todas las specs siguientes.

## Contexto (`src/graphql/contexto.ts`)

| Campo | Tipo | Origen | Notas |
|---|---|---|---|
| `usuario` | `UsuarioSesion \| null` | `obtenerSesion(req)?.usuario` | `null` si no hay cookie, vence o no existe |
| `loaders` | `Loaders` (objeto vacío por ahora) | se crea por petición | La spec 010 agrega los DataLoader |

- Se crea **una vez por petición HTTP**; nunca se comparte entre peticiones (los loaders cachean).
- En tests se construye directamente con `crearContextoDePrueba(perfil)`.

## UsuarioSesion → `Usuario` (GraphQL)

| GraphQL | Interno (`src/tipos.ts`) | Transformación |
|---|---|---|
| `id: ID!` | `id: number` | `String(id)` |
| `usuario: String!` | `username: string` | igual |
| `rol: Rol!` | `rol: 'admin' \| 'barista' \| 'mozo' \| 'cliente'` | `admin→ADMIN`, `barista→BARISTA`, `mozo→MOZO`, `cliente→CLIENTE` |

## Error esperado

| Código | Constructor (`errores.ts`) | Mensaje por defecto |
|---|---|---|
| `BAD_USER_INPUT` | `entradaInvalida(mensaje)` | (lo indica quien lo lanza) |
| `NOT_FOUND` | `noEncontrado(mensaje)` | (lo indica quien lo lanza) |
| `UNAUTHENTICATED` | `noAutenticado()` | «Necesitás iniciar sesión.» |
| `FORBIDDEN` | `prohibido()` | «No tenés permisos para esta operación.» |
| `TOO_MANY_REQUESTS` | `demasiadosIntentos()` | «Demasiados intentos. Probá de nuevo en unos minutos.» |
| `NOT_IMPLEMENTED` (transitorio) | `noImplementado()` | «Esta operación todavía no está disponible.» |

Regla: los mensajes son fijos o los arma el servidor; nunca concatenan entrada del usuario.

## Perfiles de prueba (arnés)

| Perfil | `usuario` del contexto |
|---|---|
| `anonimo` | `null` |
| `cliente` | `{ id: 101, username: 'cliente_prueba', rol: 'cliente', nombre: 'Cliente' }` |
| `barista` | `{ id: 102, username: 'barista_prueba', rol: 'barista', nombre: 'Barista' }` |
| `admin` | `{ id: 103, username: 'admin_prueba', rol: 'admin', nombre: 'Admin' }` |
