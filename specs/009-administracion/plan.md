# Plan técnico: 009 — Administración

## Enfoque

Mover las rutas de administración a resolvers protegidos por un helper de rol. El reporte por
origen se implementa en el servicio con fechas y `mesaId` parametrizados. Los cinco reportes del
panel se exponen como queries para no perder funcionalidad al retirar REST. El ping conserva la
lista blanca, usa un runner inyectable y devuelve solo un booleano.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/schema.graphql` | `ReporteOrigen`, `Facturacion`, `ProductoMasVendido`, `CantidadPorTipo`, `VentaPorVariedad`, `usuarios`, reportes y mutaciones admin |
| `src/graphql/resolvers/query.ts` | `usuarios`, `reportePorOrigen` y los cinco reportes del panel |
| `src/graphql/resolvers/mutation.ts` | `cambiarRol`, `probarConexion`, CRUD, `cambiarContrasena` |
| `src/graphql/seguridad.ts` | `exigirRol` (se centraliza en 016) |
| `src/services/reportes.service.ts` | `porOrigen(desde, hasta, mesaId)`; reutiliza las cinco funciones del panel |
| `src/services/catalogo.service.ts` | Borrado lógico y validación de producto |
| `src/services/usuarios.service.ts` | `cambiarRol`, `cambiarPassword` por id de sesión |
| `src/services/ping.service.ts` | `ejecutarPing(host, runner?)` con flag por plataforma |
| `tests/graphql/admin.test.ts` | CA-1 a CA-13 |

## Cambios de esquema o datos

- `productos.activo` ya existe; el borrado pasa a ser `UPDATE productos SET activo = false`.
- No se agregan tablas.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/admin-validacion.test.ts` | CA-4, CA-8, CA-12 |
| Resolvers | `tests/graphql/admin.test.ts` | CA-1, CA-5, CA-6, CA-9, CA-10, CA-13 |
| Integración | `tests/graphql/admin.test.ts` | CA-2, CA-3, CA-7, CA-11 |
| Seguridad | `tests/graphql/admin-seguridad.test.ts` | CA-5, CA-9, CA-10, CA-13 |

`CA-9` usa `ejecutarPing` con un runner doble: se prueba el flag por plataforma y que el host
malicioso nunca llega a `spawn`, sin ejecutar un ping real.

## Riesgos

- `spawn` con `shell: false` y argumentos separados; nunca `exec`. El flag `-c` no existe en
  Windows: usar `-n` en `win32`.
- Un ping real en un test es lento y no determinista: inyectar el runner.
- El reporte debe usar `precio_unitario`, no el precio actual.
- `actualizarProducto` no debe permitir cambiar `tipo` ni `id` desde el input.
- Un `UPDATE` de rol sin verificar el id de la sesión reabre la falla 19.
- `ventasPorVariedad` no debe copiar la concatenación SQL del REST del TP4.

## Orden de commits

1. `spec: 009 administracion`
2. `test: 009 administracion (rojo)`
3. `feat: 009 administracion (verde)`
4. `refactor: 009 administracion` (solo si hace falta)
